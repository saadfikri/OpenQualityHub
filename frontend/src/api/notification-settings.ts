import api from './client';
import type { Page } from '@/types/api';
import type {
  NotificationChannel,
  AlertRule,
  AlertEvent,
  ScheduledReport,
  ReportExecution,
} from '@/types/notifications';

export const notificationChannelsApi = {
  getAll: () =>
    api.get<NotificationChannel[]>('/notification-channels').then(r => r.data),
  create: (data: {
    channelType: string;
    emailAddress?: string;
    slackWebhookUrl?: string;
    teamsWebhookUrl?: string;
    eventTypes?: string[];
  }) => api.post<NotificationChannel>('/notification-channels', data).then(r => r.data),
  update: (
    id: string,
    data: Partial<{
      enabled: boolean;
      eventTypes: string[];
      emailAddress: string;
      slackWebhookUrl: string;
      teamsWebhookUrl: string;
    }>,
  ) =>
    api.put<NotificationChannel>(`/notification-channels/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/notification-channels/${id}`),
  test: (id: string) => api.post(`/notification-channels/${id}/test`),
};

export const alertRulesApi = {
  getAll: (params?: Record<string, string>) =>
    api.get<Page<AlertRule>>('/alert-rules', { params }).then(r => r.data),
  create: (data: {
    projectId: string;
    ruleName: string;
    metricType: string;
    operator: string;
    threshold: number;
    notifyChannels?: string[];
    cooldownMinutes?: number;
  }) => api.post<AlertRule>('/alert-rules', data).then(r => r.data),
  update: (id: string, data: Partial<AlertRule>) =>
    api.put<AlertRule>(`/alert-rules/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/alert-rules/${id}`),
  getEvents: (id: string, params?: Record<string, string>) =>
    api.get<Page<AlertEvent>>(`/alert-rules/${id}/events`, { params }).then(r => r.data),
};

export const scheduledReportsApi = {
  getAll: () =>
    api.get<Page<ScheduledReport>>('/scheduled-reports').then(r => r.data),
  create: (data: {
    reportName: string;
    projectId?: string;
    frequency: string;
    reportType: string;
    format?: string;
    sendEmail?: boolean;
    sendSlack?: boolean;
  }) => api.post<ScheduledReport>('/scheduled-reports', data).then(r => r.data),
  update: (id: string, data: Partial<ScheduledReport>) =>
    api.put<ScheduledReport>(`/scheduled-reports/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/scheduled-reports/${id}`),
  runNow: (id: string) =>
    api.post<ReportExecution>(`/scheduled-reports/${id}/run-now`).then(r => r.data),
  getExecutions: () =>
    api.get<Page<ReportExecution>>('/scheduled-reports/executions').then(r => r.data),
  downloadReport: (executionId: string) =>
    api.get<Blob>(`/scheduled-reports/executions/${executionId}/download`, {
      responseType: 'blob',
    }).then(r => r.data),
};
