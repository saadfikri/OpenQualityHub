import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, ChevronLeft, ChevronRight, Clock, CalendarClock, Percent } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';
import { capacityApi } from '@/api/qa-services';
import { Badge } from '@/components/ui/Badge';

interface Team {
  teamId: string;
  teamName: string;
  totalHours: number;
  allocatedHours: number;
  availableHours: number;
  activeRequests: number;
  estimatedWorkload: number;
  utilizationLevel: string;
}

interface CapacityOverview {
  teams: Team[];
  totalAvailableHours: number;
  totalAllocatedHours: number;
  totalActiveRequests: number;
}

const CARD =
  'bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5 transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5';

function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getMonday(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return formatLocalDate(d);
}

function shiftWeek(dateStr: string, delta: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + delta * 7);
  return formatLocalDate(d);
}

function utilizationBadgeVariant(level: string): 'info' | 'success' | 'danger' | 'default' {
  switch (level) {
    case 'UNDER_UTILIZED':
      return 'info';
    case 'OPTIMAL':
      return 'success';
    case 'OVER_UTILIZED':
      return 'danger';
    default:
      return 'default';
  }
}

function formatLevel(level: string): string {
  return level.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function CapacityPage() {
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));

  const { data, isLoading, error } = useQuery<CapacityOverview>({
    queryKey: ['capacity', weekStart],
    queryFn: () => capacityApi.getOverview(weekStart),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--oqh-blue)]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-lg">
        Failed to load capacity data.
      </div>
    );
  }

  const utilizationRate =
    data.totalAvailableHours > 0
      ? ((data.totalAllocatedHours / data.totalAvailableHours) * 100).toFixed(1)
      : '0.0';

  const kpis = [
    {
      label: 'Total Available Hours',
      value: data.totalAvailableHours,
      icon: Clock,
      color: 'bg-[var(--oqh-blue)]',
    },
    {
      label: 'Total Allocated Hours',
      value: data.totalAllocatedHours,
      icon: CalendarClock,
      color: 'bg-emerald-500',
    },
    {
      label: 'Utilization Rate',
      value: `${utilizationRate}%`,
      icon: Percent,
      color: 'bg-amber-500',
    },
  ];

  const chartData = data.teams.map((t) => ({
    name: t.teamName,
    allocated: t.allocatedHours,
    available: t.availableHours,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-[var(--oqh-blue)] text-white">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)]">Capacity Planning</h1>
        </div>

        {/* Week selector */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekStart(shiftWeek(weekStart, -1))}
            className="p-2 rounded-lg border border-[var(--oqh-border)] hover:bg-[var(--oqh-active-bg)] transition-colors"
            aria-label="Previous week"
          >
            <ChevronLeft className="w-4 h-4 text-[var(--oqh-text-muted)]" />
          </button>
          <input
            type="date"
            value={weekStart}
            onChange={(e) => setWeekStart(getMonday(new Date(e.target.value)))}
            className="rounded-lg border border-[var(--oqh-border)] px-3 py-2 text-sm text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]/30 focus:border-[var(--oqh-blue)]"
          />
          <button
            type="button"
            onClick={() => setWeekStart(shiftWeek(weekStart, 1))}
            className="p-2 rounded-lg border border-[var(--oqh-border)] hover:bg-[var(--oqh-active-bg)] transition-colors"
            aria-label="Next week"
          >
            <ChevronRight className="w-4 h-4 text-[var(--oqh-text-muted)]" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={CARD}>
            <div className="flex items-center gap-3">
              <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${kpi.color} text-white`}>
                <kpi.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-[var(--oqh-text-muted)]">{kpi.label}</p>
                <p className="text-2xl font-bold text-[var(--oqh-text)]">{kpi.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bar Chart */}
      {chartData.length > 0 && (
        <div className={CARD}>
          <h2 className="text-lg font-semibold text-[var(--oqh-text)] mb-4">
            Hours by Team
          </h2>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
              <XAxis type="number" tick={{ fontSize: 12, fill: 'var(--oqh-text-muted)' }} />
              <YAxis
                dataKey="name"
                type="category"
                width={140}
                tick={{ fontSize: 12, fill: 'var(--oqh-text-muted)' }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: '1px solid var(--oqh-border)',
                  boxShadow: 'var(--oqh-shadow)',
                }}
              />
              <Bar dataKey="allocated" name="Allocated" fill="var(--oqh-blue)" radius={[0, 4, 4, 0]} />
              <Bar dataKey="available" name="Available" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Team Table */}
      <div className={CARD}>
        <h2 className="text-lg font-semibold text-[var(--oqh-text)] mb-4">
          Team Breakdown
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--oqh-border)]">
            <thead className="bg-[#F7F9FC]">
              <tr>
                {['Team Name', 'Total Hours', 'Allocated', 'Available', 'Active Requests', 'Utilization Level'].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--oqh-border)]">
              {data.teams.map((team) => (
                <tr key={team.teamId} className="hover:bg-[var(--oqh-active-bg)] transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-[var(--oqh-text)]">
                    {team.teamName}
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--oqh-text-muted)]">
                    {team.totalHours}
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--oqh-text-muted)]">
                    {team.allocatedHours}
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--oqh-text-muted)]">
                    {team.availableHours}
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--oqh-text-muted)]">
                    {team.activeRequests}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={utilizationBadgeVariant(team.utilizationLevel)}>
                      {formatLevel(team.utilizationLevel)}
                    </Badge>
                  </td>
                </tr>
              ))}
              {data.teams.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--oqh-text-muted)]">
                    No capacity data for this week.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
