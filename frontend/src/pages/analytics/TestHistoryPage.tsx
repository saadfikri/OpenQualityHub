import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock, CheckCircle, XCircle, SkipForward } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { analyticsApi } from '@/api/analytics';

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PASSED: 'bg-green-100 text-green-700',
    FAILED: 'bg-red-100 text-red-700',
    SKIPPED: 'bg-gray-100 text-gray-600',
    ERROR: 'bg-orange-100 text-orange-700',
  };
  return (
    <span
      className={`px-2 py-0.5 text-xs rounded font-medium ${styles[status] ?? 'bg-gray-100 text-gray-600'}`}
    >
      {status}
    </span>
  );
}

export function TestHistoryPage() {
  const { testIdentityId } = useParams<{ testIdentityId: string }>();
  const [days, setDays] = useState(30);

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'timeline', testIdentityId, days],
    queryFn: () =>
      analyticsApi.getTimeline(testIdentityId!, { days: String(days), size: '100' }),
    enabled: !!testIdentityId,
  });

  const items = data?.content ?? [];

  const chartData = [...items].reverse().map((item, i) => ({
    index: i + 1,
    durationMs: item.durationMs,
    status: item.status,
    date: new Date(item.executedAt).toLocaleDateString(),
  }));

  const itemsWithDuration = items.filter((i) => i.durationMs != null);
  const avgDuration =
    itemsWithDuration.length > 0
      ? itemsWithDuration.reduce((acc, b) => acc + (b.durationMs ?? 0), 0) /
        itemsWithDuration.length
      : 0;

  const passCount = items.filter((i) => i.status === 'PASSED').length;
  const failCount = items.filter(
    (i) => i.status === 'FAILED' || i.status === 'ERROR'
  ).length;
  const passRate = items.length > 0 ? Math.round((passCount / items.length) * 100) : 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        <Link
          to="/analytics"
          className="p-2 hover:bg-[#F7F9FC] rounded-md transition-colors shrink-0"
          aria-label="Back to Test Analytics"
        >
          <ArrowLeft className="h-5 w-5 text-[var(--oqh-text-muted)]" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-[var(--oqh-text)]">Test Execution History</h1>
          <p className="text-sm text-[var(--oqh-text-muted)] mt-1">
            Execution timeline for this test identity
          </p>
        </div>
        <div className="flex gap-1 shrink-0">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${
                days === d
                  ? 'bg-[var(--oqh-blue)] text-white border-[var(--oqh-blue)]'
                  : 'border-[var(--oqh-border)] text-[var(--oqh-text-muted)] hover:border-[var(--oqh-blue)] hover:text-[var(--oqh-text)]'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-4">
          <div className="text-xs text-[var(--oqh-text-muted)] font-medium uppercase tracking-wide mb-1">
            Executions
          </div>
          <div className="text-2xl font-bold text-[var(--oqh-text)]">{items.length}</div>
        </div>
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-4">
          <div className="text-xs text-[var(--oqh-text-muted)] font-medium uppercase tracking-wide mb-1">
            Pass Rate
          </div>
          <div
            className={`text-2xl font-bold ${
              passRate >= 80
                ? 'text-green-600'
                : passRate >= 60
                  ? 'text-orange-500'
                  : 'text-red-500'
            }`}
          >
            {items.length > 0 ? `${passRate}%` : '--'}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-4">
          <div className="text-xs text-[var(--oqh-text-muted)] font-medium uppercase tracking-wide mb-1">
            Failures
          </div>
          <div className="text-2xl font-bold text-red-500">
            {items.length > 0 ? failCount : '--'}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-4">
          <div className="text-xs text-[var(--oqh-text-muted)] font-medium uppercase tracking-wide mb-1">
            Avg Duration
          </div>
          <div className="text-2xl font-bold text-[var(--oqh-text)]">
            {avgDuration > 0 ? `${Math.round(avgDuration)}ms` : '--'}
          </div>
        </div>
      </div>

      {/* Duration chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-6">
          <h2 className="text-base font-semibold text-[var(--oqh-text)] mb-4 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--oqh-text-muted)]" />
            Duration Over Time
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--oqh-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v: number) => `${v}ms`}
              />
              <Tooltip formatter={(v) => [`${v ?? 0}ms`, 'Duration']} />
              {avgDuration > 0 && (
                <ReferenceLine
                  y={avgDuration}
                  stroke="#94A3B8"
                  strokeDasharray="4 4"
                  label={{ value: 'avg', position: 'right', fontSize: 11, fill: '#94A3B8' }}
                />
              )}
              <Line
                type="monotone"
                dataKey="durationMs"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ r: 3 }}
                connectNulls
                name="Duration"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Execution list */}
      <div className="bg-white rounded-lg border border-[var(--oqh-border)]">
        <div className="p-4 border-b border-[var(--oqh-border)]">
          <h2 className="text-base font-semibold text-[var(--oqh-text)]">Execution Log</h2>
        </div>
        {isLoading ? (
          <div className="p-8 text-center text-[var(--oqh-text-muted)]">Loading...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-[var(--oqh-text-muted)]">
            No executions found for this period
          </div>
        ) : (
          <div className="divide-y divide-[var(--oqh-border)]">
            {items.map((item) => (
              <div key={item.id} className="p-4 hover:bg-[#F7F9FC] transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.status === 'PASSED' ? (
                      <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                    ) : item.status === 'SKIPPED' ? (
                      <SkipForward className="h-4 w-4 text-gray-400 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={item.status} />
                        {item.environment && (
                          <span className="text-xs text-[var(--oqh-text-muted)] bg-[#F7F9FC] border border-[var(--oqh-border)] px-2 py-0.5 rounded">
                            {item.environment}
                          </span>
                        )}
                        {item.retryCount > 0 && (
                          <span className="text-xs text-orange-600 font-medium">
                            retry #{item.retryCount}
                          </span>
                        )}
                      </div>
                      {item.errorMessage && (
                        <p className="text-xs text-red-600 mt-1 truncate max-w-lg font-mono">
                          {item.errorMessage}
                        </p>
                      )}
                      <p className="text-xs text-[var(--oqh-text-muted)] mt-0.5 truncate max-w-sm">
                        {item.testRunName}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm text-[var(--oqh-text-muted)]">
                      {new Date(item.executedAt).toLocaleString()}
                    </div>
                    {item.durationMs != null && (
                      <div className="text-xs text-[var(--oqh-text-muted)] mt-0.5">
                        {item.durationMs}ms
                      </div>
                    )}
                    {item.branch && (
                      <div className="text-xs text-[var(--oqh-blue)] mt-0.5 font-mono">
                        {item.branch}
                      </div>
                    )}
                    {item.commitSha && (
                      <div className="text-xs text-[var(--oqh-text-muted)] mt-0.5 font-mono">
                        {item.commitSha.slice(0, 7)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
