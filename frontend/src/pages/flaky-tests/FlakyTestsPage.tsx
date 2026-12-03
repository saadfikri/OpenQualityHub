import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Activity, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { flakyTestsApi } from '@/api/flaky-tests';
import type { FlakyTestItem, FlakyTestSummary } from '@/api/flaky-tests';
import type { Page } from '@/types/api';
import { Badge } from '@/components/ui/Badge';

const PIE_COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#9ca3af'];

function formatDuration(ms: number | null) {
  if (ms === null) return '-';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function FlakyTestsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [flakyOnly, setFlakyOnly] = useState(true);

  const { data: summary, isLoading: summaryLoading } = useQuery<FlakyTestSummary>({
    queryKey: ['flaky-summary'],
    queryFn: flakyTestsApi.getSummary,
  });

  const { data, isLoading } = useQuery<Page<FlakyTestItem>>({
    queryKey: ['flaky-tests', page, flakyOnly],
    queryFn: () => flakyTestsApi.getAll({ page: String(page), size: '20', flakyOnly: String(flakyOnly) }),
  });

  const tests = data?.content ?? [];

  if (summaryLoading || isLoading) {
    return <div className="flex items-center justify-center h-64 text-[var(--oqh-text-muted)]">Loading flaky test data...</div>;
  }

  const classificationData = summary?.byClassification?.map((c) => ({
    name: c.classification.replaceAll('_', ' '),
    value: c.count,
  })) ?? [];

  const projectData = summary?.byProject?.map((p) => ({
    name: p.projectName,
    flaky: p.flakyCount,
    total: p.totalIdentities,
  })) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
          <AlertTriangle className="h-7 w-7 text-[var(--oqh-blue)]" />
          Flaky Tests
        </h1>
        <p className="mt-1 text-sm text-[var(--oqh-text-muted)]">
          Identify and track unstable tests across your test suite.
        </p>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="h-4 w-4 text-[var(--oqh-blue)]" />
              <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Total Identities</span>
            </div>
            <p className="text-2xl font-bold text-[var(--oqh-text)]">{summary.totalTestIdentities}</p>
          </div>
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Flaky Tests</span>
            </div>
            <p className="text-2xl font-bold text-amber-600">{summary.flakyTestCount}</p>
          </div>
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-red-500" />
              <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Flaky Rate</span>
            </div>
            <p className="text-2xl font-bold text-red-600">{summary.flakyPercentage?.toFixed(1) ?? 0}%</p>
          </div>
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Projects Affected</span>
            </div>
            <p className="text-2xl font-bold text-[var(--oqh-text)]">{summary.byProject?.filter((p) => p.flakyCount > 0).length ?? 0}</p>
          </div>
        </div>
      )}

      {/* Charts */}
      {summary && (classificationData.length > 0 || projectData.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {classificationData.length > 0 && (
            <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
              <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Failure Classification</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={classificationData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                    {classificationData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          {projectData.length > 0 && (
            <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
              <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Flaky Tests by Project</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={projectData} layout="vertical">
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="flaky" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Filter toggle */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => { setFlakyOnly(true); setPage(0); }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${flakyOnly ? 'bg-[var(--oqh-active-bg)] text-[var(--oqh-blue)]' : 'bg-[#F7F9FC] text-[var(--oqh-text-muted)]'}`}
        >
          Flaky Only
        </button>
        <button
          onClick={() => { setFlakyOnly(false); setPage(0); }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${!flakyOnly ? 'bg-[var(--oqh-active-bg)] text-[var(--oqh-blue)]' : 'bg-[#F7F9FC] text-[var(--oqh-text-muted)]'}`}
        >
          All Tests
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)] transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
        <table className="min-w-full divide-y divide-[var(--oqh-border)]">
          <thead className="bg-[#F7F9FC]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Test Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Project</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Score</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Executions</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Pass / Fail</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Classification</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Avg Duration</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Last Seen</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[var(--oqh-border)]">
            {tests.map((t) => (
              <tr key={t.id} className="hover:bg-[#F7F9FC] transition-colors cursor-pointer" onClick={() => navigate(`/flaky-tests/${t.id}`)}>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-[var(--oqh-text)]">{t.testName}</div>
                  {t.className && <div className="text-xs text-[var(--oqh-text-muted)] font-mono">{t.className}</div>}
                  {t.suiteName && <div className="text-xs text-[#9BA8B9]">{t.suiteName}</div>}
                </td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{t.projectName}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, t.flakyScore)}%`,
                          backgroundColor: t.flakyScore >= 50 ? '#ef4444' : t.flakyScore >= 20 ? '#f59e0b' : '#3b82f6',
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium text-[var(--oqh-text)]">{(t.flakyScore ?? 0).toFixed(1)}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{t.totalExecutions}</td>
                <td className="px-6 py-4 text-sm">
                  <span className="text-emerald-600">{t.totalPassed}</span>
                  <span className="text-[var(--oqh-text-muted)]"> / </span>
                  <span className="text-red-600">{t.totalFailed}</span>
                </td>
                <td className="px-6 py-4">
                  {t.failureClassification ? (
                    <Badge variant={
                      t.failureClassification === 'PRODUCT_DEFECT' ? 'danger'
                        : t.failureClassification === 'INFRASTRUCTURE' ? 'warning'
                        : t.failureClassification === 'TEST_INSTABILITY' ? 'info'
                        : 'default'
                    }>
                      {t.failureClassification.replaceAll('_', ' ')}
                    </Badge>
                  ) : (
                    <span className="text-sm text-[var(--oqh-text-muted)]">-</span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{formatDuration(t.avgDurationMs)}</td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)] whitespace-nowrap">
                  {t.lastSeenAt ? new Date(t.lastSeenAt).toLocaleDateString() : '-'}
                </td>
              </tr>
            ))}
            {tests.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-[var(--oqh-text-muted)]">
                  {flakyOnly ? 'No flaky tests detected. Great job!' : 'No test identities found.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--oqh-text-muted)]">Page {data.number + 1} of {data.totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={data.first} className="px-3 py-1.5 text-sm font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Previous</button>
            <button onClick={() => setPage((p) => p + 1)} disabled={data.last} className="px-3 py-1.5 text-sm font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
