import api from './client';
import type { Page } from '@/types/api';
import type {
  TimelineItem,
  FlakyTrendResponse,
  PassRateTrendPoint,
  EnvironmentComparisonResponse,
  RegressionItem,
  DashboardWidget,
} from '@/types/analytics';

export const analyticsApi = {
  getTimeline: (testIdentityId: string, params?: Record<string, string>) =>
    api
      .get<Page<TimelineItem>>(`/analytics/${testIdentityId}/timeline`, { params })
      .then((r) => r.data),

  getFlakyTrend: (params: Record<string, string>) =>
    api.get<FlakyTrendResponse>('/analytics/flaky-trends', { params }).then((r) => r.data),

  getPassRateTrend: (params: Record<string, string>) =>
    api.get<PassRateTrendPoint[]>('/analytics/pass-rate-trend', { params }).then((r) => r.data),

  getEnvComparison: (params: Record<string, string>) =>
    api
      .get<EnvironmentComparisonResponse>('/analytics/env-comparison', { params })
      .then((r) => r.data),

  getRegressions: (params?: Record<string, string>) =>
    api.get<Page<RegressionItem>>('/analytics/regressions', { params }).then((r) => r.data),

  updateRegressionStatus: (id: string, status: string) =>
    api.patch<RegressionItem>(`/analytics/regressions/${id}`, { status }).then((r) => r.data),

  getWidgets: (params?: Record<string, string>) =>
    api.get<DashboardWidget[]>('/dashboard/widgets', { params }).then((r) => r.data),

  createWidget: (data: Partial<DashboardWidget>) =>
    api.post<DashboardWidget>('/dashboard/widgets', data).then((r) => r.data),

  updateWidget: (id: string, data: Partial<DashboardWidget>) =>
    api.put<DashboardWidget>(`/dashboard/widgets/${id}`, data).then((r) => r.data),

  updateLayout: (
    updates: {
      widgetId: string;
      gridX: number;
      gridY: number;
      gridWidth: number;
      gridHeight: number;
      visible: boolean;
    }[]
  ) => api.put('/dashboard/widgets/layout', updates).then((r) => r.data),

  deleteWidget: (id: string) => api.delete(`/dashboard/widgets/${id}`).then((r) => r.data),
};
