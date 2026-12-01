import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { maestroApi } from '@/api/maestro';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Smartphone, List, TrendingUp } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';

function platformBadgeVariant(platform: string): 'info' | 'success' | 'default' {
  switch (platform) {
    case 'IOS': return 'info';
    case 'ANDROID': return 'success';
    case 'WEB': return 'default';
    default: return 'default';
  }
}


export default function MaestroPage() {
  const navigate = useNavigate();

  const { data: dashboard, isLoading, error } = useQuery({
    queryKey: ['maestro-dashboard'],
    queryFn: maestroApi.getDashboard,
  });

  if (isLoading) {
    return <div className="text-center py-12 text-[var(--oqh-text-muted)]">Loading...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-lg">
        Failed to load Maestro dashboard data.
      </div>
    );
  }

  const passRateData = dashboard ? [
    { name: 'Passed', value: dashboard.passedFlows, color: '#10b981' },
    { name: 'Failed', value: dashboard.failedFlows, color: '#ef4444' },
  ].filter((d) => d.value > 0) : [];

  const topFailing = dashboard?.flowAnalytics?.topFailing ?? [];
  const flowSummaries = dashboard?.flowAnalytics?.flows ?? [];
  const platforms = dashboard?.deviceMatrix?.platforms ?? [];
  const appVersions = dashboard?.deviceMatrix?.appVersions ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)]">Maestro Mobile Testing</h1>
          <p className="mt-1 text-sm text-[var(--oqh-text-muted)]">Mobile automation results across iOS, Android, and Web</p>
        </div>
        <Button onClick={() => navigate('/maestro/flows')}>
          <List className="h-4 w-4" />
          View All Flows
        </Button>
      </div>

      {dashboard && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-3 gap-4 mb-8 sm:grid-cols-6">
            {[
              { label: 'Total Flows', value: dashboard.totalFlows },
              { label: 'Passed', value: dashboard.passedFlows },
              { label: 'Failed', value: dashboard.failedFlows },
              { label: 'Pass Rate', value: `${dashboard.passRate ?? 0}%` },
              { label: 'Devices', value: dashboard.uniqueDevices },
              { label: 'Unique Flows', value: dashboard.uniqueFlowNames },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="bg-white rounded-xl border border-[var(--oqh-border)] p-5 shadow-[var(--oqh-shadow)] transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5"
              >
                <p className="text-sm text-[var(--oqh-text-muted)]">{label}</p>
                <p className="text-2xl font-bold text-[var(--oqh-text)] mt-1">{value}</p>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
            {/* Pass Rate Donut */}
            {passRateData.length > 0 && (
              <div className="bg-white rounded-xl border border-[var(--oqh-border)] p-5 shadow-[var(--oqh-shadow)]">
                <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[var(--oqh-blue)]" /> Overall Pass Rate
                </h3>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={passRateData} dataKey="value" cx="50%" cy="50%" innerRadius={45} outerRadius={70} strokeWidth={0}>
                      {passRateData.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip formatter={(v, name) => [`${v}`, `${name}`]} />
                  </PieChart>
                </ResponsiveContainer>
                <p className="text-center text-lg font-bold text-[var(--oqh-text)]">{dashboard.passRate ?? 0}%</p>
              </div>
            )}

            {/* Top Failing Flows */}
            {topFailing.length > 0 && (
              <div className="bg-white rounded-xl border border-[var(--oqh-border)] p-5 shadow-[var(--oqh-shadow)]">
                <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Top Failing Flows</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={topFailing.slice(0, 8)} layout="vertical">
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="flowName" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="failureCount" fill="#ef4444" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Flow Summary by Status */}
            {flowSummaries.length > 0 && (
              <div className="bg-white rounded-xl border border-[var(--oqh-border)] p-5 shadow-[var(--oqh-shadow)]">
                <h3 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Flow Execution Summary</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={flowSummaries.slice(0, 10)}>
                    <XAxis dataKey="flowName" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Platform Summary */}
          {platforms.length > 0 && (
            <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)] mb-8">
              <div className="p-4 border-b border-[var(--oqh-border)]">
                <h2 className="font-semibold text-[var(--oqh-text)]">Platform Summary</h2>
              </div>
              <table className="min-w-full divide-y divide-[var(--oqh-border)]">
                <thead className="bg-[#F7F9FC]">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Platform</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Passed</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Failed</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Pass Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--oqh-border)]">
                  {platforms.map((p) => (
                    <tr key={p.platform} className="hover:bg-[#F7F9FC] transition-colors">
                      <td className="px-6 py-4"><Badge variant={platformBadgeVariant(p.platform)}>{p.platform}</Badge></td>
                      <td className="px-6 py-4 text-sm text-[var(--oqh-text)]">{p.totalFlows}</td>
                      <td className="px-6 py-4 text-sm text-emerald-600">{p.passed}</td>
                      <td className="px-6 py-4 text-sm text-red-600">{p.failed}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${p.passRate}%` }} />
                          </div>
                          <span className="text-sm font-medium text-[var(--oqh-text)]">{(p.passRate ?? 0).toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Device Matrix */}
          {(dashboard.deviceMatrix?.devices?.length ?? 0) > 0 && (
            <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)] mb-8">
              <div className="p-4 border-b border-[var(--oqh-border)]">
                <h2 className="font-semibold text-[var(--oqh-text)] flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-[var(--oqh-blue)]" />
                  Device Matrix
                </h2>
              </div>
              <table className="min-w-full divide-y divide-[var(--oqh-border)]">
                <thead className="bg-[#F7F9FC]">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Device</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Platform</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">OS Version</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--oqh-border)]">
                  {(dashboard.deviceMatrix?.devices ?? []).map((entry, idx) => (
                    <tr key={idx} className="hover:bg-[#F7F9FC] transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-[var(--oqh-text)]">{entry.deviceName}</td>
                      <td className="px-6 py-4">
                        <Badge variant={platformBadgeVariant(entry.platform)}>{entry.platform}</Badge>
                      </td>
                      <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{entry.osVersion}</td>
                      <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{entry.status}</td>
                      <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{entry.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* App Versions */}
          {appVersions.length > 0 && (
            <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)]">
              <div className="p-4 border-b border-[var(--oqh-border)]">
                <h2 className="font-semibold text-[var(--oqh-text)]">App Versions</h2>
              </div>
              <table className="min-w-full divide-y divide-[var(--oqh-border)]">
                <thead className="bg-[#F7F9FC]">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">App ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Version</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Passed</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Pass Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--oqh-border)]">
                  {appVersions.map((v, idx) => (
                    <tr key={idx} className="hover:bg-[#F7F9FC] transition-colors">
                      <td className="px-6 py-4 text-sm font-mono text-[var(--oqh-text)]">{v.appId ?? '-'}</td>
                      <td className="px-6 py-4 text-sm text-[var(--oqh-text)]">{v.appVersion ?? '-'}</td>
                      <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{v.totalFlows}</td>
                      <td className="px-6 py-4 text-sm text-emerald-600">{v.passed}</td>
                      <td className="px-6 py-4 text-sm font-medium text-[var(--oqh-text)]">{(v.passRate ?? 0).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
