import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, TrendingDown, AlertTriangle, Activity } from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { analyticsApi } from '@/api/analytics';
import { projectsApi } from '@/api/projects';
import type { ReactNode } from 'react';

export function TestAnalyticsPage() {
  const [projectId, setProjectId] = useState<string>('');
  const [days, setDays] = useState(30);

  const { data: projectsPage } = useQuery({
    queryKey: ['projects', 'all-for-analytics'],
    queryFn: () => projectsApi.getAll(0, 100),
  });

  const projects = projectsPage?.content ?? [];

  const { data: passRateTrend, isLoading: loadingPassRate } = useQuery({
    queryKey: ['analytics', 'pass-rate', projectId, days],
    queryFn: () =>
      analyticsApi.getPassRateTrend({
        projectId,
        days: String(days),
      }),
    enabled: !!projectId,
  });

  const { data: flakyTrend } = useQuery({
    queryKey: ['analytics', 'flaky-trend', projectId, days],
    queryFn: () =>
      analyticsApi.getFlakyTrend({
        projectId,
        days: String(days),
      }),
    enabled: !!projectId,
  });

  const { data: envComparison } = useQuery({
    queryKey: ['analytics', 'env-comparison', projectId, days],
    queryFn: () =>
      analyticsApi.getEnvComparison({
        ...(projectId && { projectId }),
        days: String(days),
      }),
    enabled: !!projectId,
  });

  const { data: regressions } = useQuery({
    queryKey: ['analytics', 'regressions', projectId, days],
    queryFn: () =>
      analyticsApi.getRegressions({
        projectId,
        days: String(days),
        status: 'OPEN',
      }),
    enabled: !!projectId,
  });

  const avgPassRate =
    passRateTrend && passRateTrend.length > 0
      ? Math.round(
          passRateTrend.reduce((acc, p) => acc + p.avgPassRate, 0) / passRateTrend.length
        )
      : null;

  const chartPassRate = passRateTrend ? [...passRateTrend].reverse() : [];
  const chartFlakyPoints =
    flakyTrend && flakyTrend.dataPoints ? [...flakyTrend.dataPoints].reverse() : [];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-[var(--oqh-blue)]" />
            Test Analytics
          </h1>
          <p className="text-sm text-[var(--oqh-text-muted)] mt-1">
            Historical trends, flaky patterns, and performance insights
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Project selector */}
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)] focus:border-transparent"
          >
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {/* Days filter */}
          <div className="flex gap-1">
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
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Avg Pass Rate"
          value={avgPassRate !== null ? `${avgPassRate}%` : '--'}
          icon={<Activity className="h-5 w-5 text-green-500" />}
        />
        <StatCard
          title="Flaky Tests"
          value={flakyTrend ? String(flakyTrend.totalFlakyTests) : '--'}
          icon={<AlertTriangle className="h-5 w-5 text-orange-500" />}
        />
        <StatCard
          title="Environments"
          value={envComparison ? String(envComparison.environments.length) : '--'}
          icon={<BarChart3 className="h-5 w-5 text-[var(--oqh-blue)]" />}
        />
        <StatCard
          title="Open Regressions"
          value={regressions ? String(regressions.totalElements) : '--'}
          icon={<TrendingDown className="h-5 w-5 text-red-500" />}
        />
      </div>

      {/* Pass Rate Trend */}
      <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-6">
        <h2 className="text-base font-semibold text-[var(--oqh-text)] mb-4">Pass Rate Trend</h2>
        {loadingPassRate ? (
          <div className="h-64 flex items-center justify-center text-[var(--oqh-text-muted)]">
            Loading...
          </div>
        ) : chartPassRate.length > 0 ? (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartPassRate}>
              <defs>
                <linearGradient id="passRateGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--oqh-border)" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={(d: string) => d.slice(5)}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 12 }}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                formatter={(v) => [`${Number(v ?? 0).toFixed(1)}%`, 'Pass Rate']}
              />
              <Area
                type="monotone"
                dataKey="avgPassRate"
                stroke="#3B82F6"
                strokeWidth={2}
                fill="url(#passRateGradient)"
                dot={false}
                name="Pass Rate"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-[var(--oqh-text-muted)]">
            No data for this period
          </div>
        )}
      </div>

      {/* Flaky Trend + Env Comparison side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Flaky Trend */}
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-6">
          <h2 className="text-base font-semibold text-[var(--oqh-text)] mb-4">
            Flaky Test Trend
          </h2>
          {chartFlakyPoints.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartFlakyPoints}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--oqh-border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(d: string) => d.slice(5)}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="flakyCount"
                  fill="#F97316"
                  radius={[3, 3, 0, 0]}
                  name="Flaky Tests"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-[var(--oqh-text-muted)]">
              No flaky data
            </div>
          )}
        </div>

        {/* Environment Comparison */}
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-6">
          <h2 className="text-base font-semibold text-[var(--oqh-text)] mb-4">
            Pass Rate by Environment
          </h2>
          {envComparison && envComparison.environments.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={envComparison.environments} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--oqh-border)" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="environment"
                  tick={{ fontSize: 11 }}
                  width={80}
                />
                <Tooltip
                  formatter={(v) => [`${Number(v ?? 0).toFixed(1)}%`, 'Pass Rate']}
                />
                <Bar dataKey="passRate" fill="#3B82F6" radius={[0, 3, 3, 0]} name="Pass Rate" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-[var(--oqh-text-muted)]">
              {projectId ? 'No environment data' : 'Select a project to see environments'}
            </div>
          )}
        </div>
      </div>

      {/* Regressions table */}
      <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-6">
        <h2 className="text-base font-semibold text-[var(--oqh-text)] mb-4 flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-red-500" />
          Duration Regressions
          {regressions && regressions.totalElements > 0 && (
            <span className="ml-2 px-2 py-0.5 text-xs bg-red-100 text-red-700 rounded-full">
              {regressions.totalElements} open
            </span>
          )}
        </h2>
        {regressions && regressions.content.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--oqh-border)]">
                  <th className="text-left py-2 px-3 text-[var(--oqh-text-muted)] font-medium">
                    Test
                  </th>
                  <th className="text-left py-2 px-3 text-[var(--oqh-text-muted)] font-medium">
                    Type
                  </th>
                  <th className="text-right py-2 px-3 text-[var(--oqh-text-muted)] font-medium">
                    Baseline
                  </th>
                  <th className="text-right py-2 px-3 text-[var(--oqh-text-muted)] font-medium">
                    Current
                  </th>
                  <th className="text-right py-2 px-3 text-[var(--oqh-text-muted)] font-medium">
                    Deviation
                  </th>
                  <th className="text-left py-2 px-3 text-[var(--oqh-text-muted)] font-medium">
                    Detected
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--oqh-border)]">
                {regressions.content.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F7F9FC]">
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-[var(--oqh-text)] truncate max-w-[200px]">
                        {r.testName}
                      </div>
                      {r.className && (
                        <div className="text-xs text-[var(--oqh-text-muted)] font-mono truncate max-w-[200px]">
                          {r.className}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 text-xs bg-orange-100 text-orange-700 rounded">
                        {r.regressionType.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--oqh-text-muted)]">
                      {r.baselineMs}ms
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--oqh-text)]">
                      {r.currentMs}ms
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-red-600 font-medium">
                        +{r.deviationPercent.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[var(--oqh-text-muted)] text-xs">
                      {new Date(r.detectedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-[var(--oqh-text-muted)]">
            No open regressions detected
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-[var(--oqh-text-muted)] font-medium uppercase tracking-wide">
          {title}
        </span>
        {icon}
      </div>
      <div className="text-2xl font-bold text-[var(--oqh-text)]">{value}</div>
    </div>
  );
}
