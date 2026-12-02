import api from './client';
import type { Page } from '@/types/api';

export interface SlaItem {
  id: string;
  name: string;
  description: string | null;
  priorityLevel: number;
  responseTimeHours: number;
  resolutionTimeHours: number;
  businessHoursOnly: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSlaPayload {
  name: string;
  description?: string;
  priorityLevel: number;
  responseTimeHours: number;
  resolutionTimeHours: number;
  businessHoursOnly?: boolean;
}

export const qaServicesApi = {
  list: (params?: Record<string, string>) =>
    api.get('/qa-services', { params }).then((r) => r.data),
};

export const qaRequestsApi = {
  list: (params?: Record<string, string>) =>
    api.get('/qa-requests', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get(`/qa-requests/${id}`).then((r) => r.data),

  create: (data: {
    title: string;
    description?: string;
    qaServiceId: string;
    requestingTeamId: string;
    projectId?: string;
    impact: string;
    urgency: string;
    estimatedHours?: number;
  }) => api.post('/qa-requests', data).then((r) => r.data),

  transition: (id: string, status: string, comment?: string) =>
    api.patch(`/qa-requests/${id}/transition`, null, {
      params: { status, ...(comment ? { comment } : {}) },
    }).then((r) => r.data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/qa-requests/${id}`, data).then((r) => r.data),

  overridePriority: (id: string, priority: number, reason: string) =>
    api.patch(`/qa-requests/${id}/priority-override`, { priority, reason }).then((r) => r.data),

  getDashboard: () =>
    api.get('/qa-requests/dashboard').then((r) => r.data),
};

export const slaApi = {
  getAll: (params?: Record<string, string>) =>
    api.get<Page<SlaItem>>('/sla', { params }).then((r) => r.data),
  getActive: () =>
    api.get<SlaItem[]>('/sla/active').then((r) => r.data),
  getById: (id: string) =>
    api.get<SlaItem>(`/sla/${id}`).then((r) => r.data),
  create: (data: CreateSlaPayload) =>
    api.post<SlaItem>('/sla', data).then((r) => r.data),
  update: (id: string, data: CreateSlaPayload) =>
    api.put<SlaItem>(`/sla/${id}`, data).then((r) => r.data),
  delete: (id: string) =>
    api.delete(`/sla/${id}`),
};

export const capacityApi = {
  getOverview: (weekStart?: string) =>
    api.get('/capacity/overview', { params: weekStart ? { weekStart } : {} }).then((r) => r.data),
};
