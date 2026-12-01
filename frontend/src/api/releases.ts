import api from './client';
import type { Page } from '@/types/api';

export interface ReleaseItem {
  id: string;
  releaseVersion: string;
  name: string | null;
  description: string | null;
  status: string;
  targetDate: string | null;
  actualDate: string | null;
  projectId: string;
  projectName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReleasePayload {
  projectId: string;
  releaseVersion: string;
  name?: string;
  description?: string;
  targetDate?: string;
  releaseNotes?: string;
}

export interface UpdateReleasePayload {
  releaseVersion?: string;
  name?: string;
  description?: string;
  status?: string;
  targetDate?: string;
  actualDate?: string;
  releaseNotes?: string;
}

export const releasesApi = {
  getAll: (params?: Record<string, string>) =>
    api.get<Page<ReleaseItem>>('/releases', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<ReleaseItem>(`/releases/${id}`).then((r) => r.data),

  create: (data: CreateReleasePayload) =>
    api.post<ReleaseItem>('/releases', data).then((r) => r.data),

  update: (id: string, data: UpdateReleasePayload) =>
    api.put<ReleaseItem>(`/releases/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/releases/${id}`),

  getDashboard: () =>
    api.get('/releases/dashboard/readiness').then((r) => r.data),

  getLatestReadiness: (releaseId: string) =>
    api.get(`/releases/${releaseId}/readiness`).then((r) => r.data),

  getReadinessHistory: (releaseId: string, params?: Record<string, string>) =>
    api.get(`/releases/${releaseId}/readiness/history`, { params }).then((r) => r.data),

  generateReadiness: (releaseId: string) =>
    api.post(`/releases/${releaseId}/readiness`).then((r) => r.data),

  getSignOffs: (releaseId: string) =>
    api.get(`/releases/${releaseId}/sign-offs`).then((r) => r.data),

  signOff: (releaseId: string, data: { decision: string; comment?: string }) =>
    api.post(`/releases/${releaseId}/sign-offs`, data).then((r) => r.data),
};
