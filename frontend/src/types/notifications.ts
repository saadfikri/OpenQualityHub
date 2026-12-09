export type ChannelType = 'EMAIL' | 'SLACK' | 'TEAMS';

export type EventType =
  | 'TEST_RUN_COMPLETED'
  | 'ALERT_TRIGGERED'
  | 'RELEASE_GATE_FAILED'
  | 'SLA_BREACH'
  | 'REPORT_READY';

export interface NotificationChannel {
  id: string;
  channelType: ChannelType;
  emailAddress: string | null;
  slackWebhookUrl: string | null;  // masked — last 8 chars only
  teamsWebhookUrl: string | null;  // masked
  eventTypes: EventType[];
  enabled: boolean;
  createdAt: string;
}

export type MetricType = 'PASS_RATE' | 'FLAKY_COUNT' | 'OPEN_REGRESSIONS' | 'OPEN_DEFECTS';
export type Operator = 'LT' | 'GT' | 'LTE' | 'GTE';

export interface AlertRule {
  id: string;
  projectId: string;
  projectName: string;
  ruleName: string;
  metricType: MetricType;
  operator: Operator;
  threshold: number;
  notifyChannels: ChannelType[];
  cooldownMinutes: number;
  lastTriggeredAt: string | null;
  enabled: boolean;
  createdAt: string;
}

export interface AlertEvent {
  id: string;
  ruleId: string;
  ruleName: string;
  projectId: string;
  projectName: string;
  metricType: MetricType;
  actualValue: number;
  threshold: number;
  message: string;
  channelsNotified: { channel: string; status: string }[];
  triggeredAt: string;
}

export type ReportFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type ReportType = 'QUALITY_SUMMARY' | 'TEST_TRENDS' | 'FLAKY_REPORT' | 'DEFECT_ANALYSIS';
export type ReportFormat = 'PDF' | 'CSV';
export type ExecutionStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface ScheduledReport {
  id: string;
  reportName: string;
  projectId: string | null;
  projectName: string | null;
  frequency: ReportFrequency;
  cronExpression: string;
  reportType: ReportType;
  format: ReportFormat;
  sendEmail: boolean;
  sendSlack: boolean;
  enabled: boolean;
  nextRunAt: string | null;
  lastRunAt: string | null;
  createdAt: string;
}

export interface ReportExecution {
  id: string;
  scheduledReportId: string | null;
  reportType: ReportType;
  format: ReportFormat;
  fileName: string | null;
  fileSize: number | null;
  status: ExecutionStatus;
  errorMessage: string | null;
  generatedAt: string | null;
  createdAt: string;
}
