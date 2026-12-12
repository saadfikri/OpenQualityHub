import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, AlertTriangle, Activity, TrendingUp, Clock } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { flakyTestsApi } from '@/api/flaky-tests';
import type { FlakyTestItem } from '@/api/flaky-tests';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const PIE_COLORS = ['#16a34a', '#ef4444', '#9ca3af'];

function formatDuration(ms: number | null) {
  if (ms === null) return '-';
  if (ms < 1000) return ms + 'ms';
  return (ms / 1000).toFixed(1) + 's';
}

function classificationBadgeVariant(classification: string): 'danger' | 'warning' | 'info' | 'default' {
  switch (classification) {
    case 'PRODUCT_DEFECT': return 'danger';
    case 'INFRASTRUCTURE': return 'warning';
    case 'TEST_INSTABILITY': return 'info';
    default: return 'default';
  }
}

function flakyScoreColor(score: number): string {
  if (score >= 50) return '#ef4444';
  if (score >= 20) return '#f59e0b';
  return '#3b82f6';
}

export function FlakyTestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: test, isLoading } = useQuery<FlakyTestItem>({
    queryKey: ['flaky-test', id],
    queryFn: () => flakyTestsApi.getById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--oqh-text-muted)]">
        Loading flaky test details...
      </div>
    );
  }

  if (!test) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/flaky-tests')}>
          <ArrowLeft className="h-4 w-4" />
          Back to Flaky Tests
        </Button>
        <div className="text-center py-12 text-[var(--oqh-text-muted)]">Flaky test not found.</div>
      </div>
    );
  }

  const passRate = test.totalExecutions > 0
    ? ((test.totalPassed / test.totalExecutions) * 100).toFixed(1)
    : '0.0';

  const pieData = [
    { name: 'Passed', value: test.totalPassed },
    { name: 'Failed', value: test.totalFailed },
    { name: 'Skipped', value: test.totalSkipped },
  ].filter((d) => d.value > 0);

  const barTotal = test.totalPassed + test.totalFailed + test.totalSkipped;
  const passedPct = barTotal > 0 ? (test.totalPassed / barTotal) * 100 : 0;
  const failedPct = barTotal > 0 ? (test.totalFailed / barTotal) * 100 : 0;
  const skippedPct = barTotal > 0 ? (test.totalSkipped / barTotal) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button variant="ghost" onClick={() => navigate('/flaky-tests')}>
        <ArrowLeft className="h-4 w-4" />
        Back to Flaky Tests
      </Button>

      {/* Header */}
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-[var(--oqh-text)]">{test.testName}</h1>
          {test.flaky && (
            <Badge variant="warning">FLAKY</Badge>
          )}
          {test.failureClassification && (
            <Badge variant={classificationBadgeVariant(test.failureClassification)}>
              {test.failureClassification.replaceAll('_', ' ')}
            </Badge>
          )}
        </div>
        {test.className && (
          <p className="mt-1 text-sm text-[var(--oqh-text-muted)] font-mono">{test.className}</p>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="h-4 w-4 text-[var(--oqh-blue)]" />
            <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Total Executions</span>
          </div>
          <p className="text-2xl font-bold text-[var(--oqh-text)]">{test.totalExecutions}</p>
        </div>

        <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Pass Rate</span>
          </div>
          <p className="text-2xl font-bold" style={{ color: Number(passRate) >= 90 ? '#16a34a' : Number(passRate) >= 70 ? '#d97706' : '#dc2626' }}>
            {passRate}%
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Flaky Score</span>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-2xl font-bold" style={{ color: flakyScoreColor(test.flakyScore ?? 0) }}>
              {(test.flakyScore ?? 0).toFixed(1)}
            </p>
            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, test.flakyScore ?? 0)}%`,
                  backgroundColor: flakyScoreColor(test.flakyScore ?? 0),
                }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-4 w-4 text-[var(--oqh-blue)]" />
            <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Avg Duration</span>
          </div>
          <p className="text-2xl font-bold text-[var(--oqh-text)]">{formatDuration(test.avgDurationMs)}</p>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column (2/3) */}
        <div className="lg:col-span-2 space-y-4">
          {/* Execution breakdown */}
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
            <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Execution Breakdown</h3>

            {/* Stacked horizontal bar */}
            <div className="space-y-3">
              <div className="w-full h-6 bg-gray-100 rounded-full overflow-hidden flex">
                {passedPct > 0 && (
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${passedPct}%` }}
                    title={`Passed: ${test.totalPassed}`}
                  />
                )}
                {failedPct > 0 && (
                  <div
                    className="h-full bg-red-500 transition-all"
                    style={{ width: `${failedPct}%` }}
                    title={`Failed: ${test.totalFailed}`}
                  />
                )}
                {skippedPct > 0 && (
                  <div
                    className="h-full bg-gray-400 transition-all"
                    style={{ width: `${skippedPct}%` }}
                    title={`Skipped: ${test.totalSkipped}`}
                  />
                )}
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500" />
                  <span className="text-[var(--oqh-text-muted)]">Passed</span>
                  <span className="font-semibold text-[var(--oqh-text)]">{test.totalPassed}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="text-[var(--oqh-text-muted)]">Failed</span>
                  <span className="font-semibold text-[var(--oqh-text)]">{test.totalFailed}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-gray-400" />
                  <span className="text-[var(--oqh-text-muted)]">Skipped</span>
                  <span className="font-semibold text-[var(--oqh-text)]">{test.totalSkipped}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Pie chart */}
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
            <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Status Distribution</h3>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, i) => {
                      const colorMap: Record<string, string> = {
                        Passed: '#16a34a',
                        Failed: '#ef4444',
                        Skipped: '#9ca3af',
                      };
                      return <Cell key={i} fill={colorMap[entry.name] ?? PIE_COLORS[i % PIE_COLORS.length]} />;
                    })}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-[var(--oqh-text-muted)] text-center py-8">No execution data available</p>
            )}
          </div>
        </div>

        {/* Right column (1/3) */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
            <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Details</h3>
            <dl className="space-y-4">
              <div>
                <dt className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Project</dt>
                <dd className="mt-1 text-sm text-[var(--oqh-text)]">{test.projectName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Suite Name</dt>
                <dd className="mt-1 text-sm text-[var(--oqh-text)]">{test.suiteName ?? '-'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Class Name</dt>
                <dd className="mt-1 text-sm text-[var(--oqh-text)]">{test.className ?? '-'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Fingerprint</dt>
                <dd className="mt-1 text-sm text-[var(--oqh-text)] font-mono truncate" title={test.fingerprint}>
                  {test.fingerprint}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">First Seen</dt>
                <dd className="mt-1 text-sm text-[var(--oqh-text)]">
                  {test.firstSeenAt ? new Date(test.firstSeenAt).toLocaleDateString() : '-'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Last Seen</dt>
                <dd className="mt-1 text-sm text-[var(--oqh-text)]">
                  {test.lastSeenAt ? new Date(test.lastSeenAt).toLocaleDateString() : '-'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Last Status</dt>
                <dd className="mt-1">
                  {test.lastStatus ? (
                    <Badge variant={
                      test.lastStatus === 'PASSED' ? 'success'
                        : test.lastStatus === 'FAILED' ? 'danger'
                        : test.lastStatus === 'SKIPPED' ? 'warning'
                        : 'default'
                    }>
                      {test.lastStatus}
                    </Badge>
                  ) : (
                    <span className="text-sm text-[var(--oqh-text-muted)]">-</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
