import api from './client';
import type { Page } from '@/types/api';

export interface FlakyTestItem {
  id: string;
  projectId: string;
  projectName: string;
  fingerprint: string;
  className: string | null;
  testName: string;
  suiteName: string | null;
  totalExecutions: number;
  totalPassed: number;
  totalFailed: number;
  totalSkipped: number;
  flakyScore: number;
  flaky: boolean;
  failureClassification: string | null;
  lastStatus: string | null;
  avgDurationMs: number | null;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
}

export interface FlakyTestSummary {
  totalTestIdentities: number;
  flakyTestCount: number;
  flakyPercentage: number;
  byClassification: { classification: string; count: number }[];
  byProject: { projectId: string; projectName: string; flakyCount: number; totalIdentities: number }[];
}

export const flakyTestsApi = {
  getSummary: () =>
    api.get<FlakyTestSummary>('/flaky-tests/summary').then((r) => r.data),

  getAll: (params?: Record<string, string>) =>
    api.get<Page<FlakyTestItem>>('/flaky-tests', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<FlakyTestItem>(`/flaky-tests/${id}`).then((r) => r.data),
};
