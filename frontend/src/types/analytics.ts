export interface TimelineItem {
  id: string;
  status: 'PASSED' | 'FAILED' | 'SKIPPED' | 'ERROR';
  durationMs: number | null;
  environment: string | null;
  branch: string | null;
  commitSha: string | null;
  errorMessage: string | null;
  retryCount: number;
  executedAt: string;
  testRunName: string;
  testRunId: string;
}

export interface FlakyTrendDataPoint {
  date: string;
  flakyCount: number;
}

export interface FlakyTrendResponse {
  projectId: string;
  granularity: 'DAILY' | 'WEEKLY';
  days: number;
  totalFlakyTests: number;
  dataPoints: FlakyTrendDataPoint[];
}

export interface PassRateTrendPoint {
  date: string;
  avgPassRate: number;
  totalTests: number;
  passed: number;
  failed: number;
}

export interface EnvironmentMetrics {
  environment: string;
  totalRuns: number;
  passedRuns: number;
  passRate: number;
}

export interface EnvironmentComparisonResponse {
  projectId: string;
  days: number;
  environments: EnvironmentMetrics[];
}

export interface RegressionItem {
  id: string;
  testIdentityId: string;
  testName: string;
  className: string | null;
  projectId: string;
  regressionType: 'P50_REGRESSION' | 'P95_REGRESSION' | 'OUTLIER';
  baselineMs: number;
  currentMs: number;
  deviationPercent: number;
  consecutiveSlowRuns: number;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  detectedAt: string;
  resolvedAt: string | null;
}

export interface DashboardWidget {
  id: string;
  widgetType: string;
  widgetTitle: string | null;
  projectId: string | null;
  projectName: string | null;
  config: Record<string, unknown>;
  gridX: number;
  gridY: number;
  gridWidth: number;
  gridHeight: number;
  visible: boolean;
  displayOrder: number;
  refreshIntervalSec: number;
  createdAt: string;
}

export type WidgetType =
  | 'PASS_RATE_TREND'
  | 'FLAKY_TREND'
  | 'ENV_COMPARISON'
  | 'REGRESSION_SUMMARY'
  | 'TEST_TIMELINE';
