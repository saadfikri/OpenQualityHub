import api from './client';
import type { Page } from '@/types/api';

export interface DefectItem {
  id: string;
  title: string;
  description: string | null;
  severity: string;
  status: string;
  priority: number;
  component: string | null;
  projectId: string;
  projectName: string;
  releaseId: string | null;
  releaseName: string | null;
  assignedToId: string | null;
  assignedToName: string | null;
  reportedById: string | null;
  reportedByName: string | null;
  resolution: string | null;
  resolvedAt: string | null;
  externalId: string | null;
  externalUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDefectPayload {
  title: string;
  description?: string;
  severity: string;
  priority: number;
  projectId: string;
  releaseId?: string;
  component?: string;
  assignedToId?: string;
  externalId?: string;
  externalUrl?: string;
}

export interface UpdateDefectPayload {
  title?: string;
  description?: string;
  severity?: string;
  status?: string;
  priority?: number;
  component?: string;
  assignedToId?: string;
  resolution?: string;
  externalId?: string;
  externalUrl?: string;
}

export const defectsApi = {
  getAll: (params?: Record<string, string>) =>
    api.get<Page<DefectItem>>('/defects', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<DefectItem>(`/defects/${id}`).then((r) => r.data),

  create: (data: CreateDefectPayload) =>
    api.post<DefectItem>('/defects', data).then((r) => r.data),

  update: (id: string, data: UpdateDefectPayload) =>
    api.put<DefectItem>(`/defects/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/defects/${id}`),
};
