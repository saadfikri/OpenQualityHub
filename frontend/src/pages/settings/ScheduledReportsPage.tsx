import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Plus,
  Trash2,
  Play,
  ChevronDown,
  ChevronUp,
  Download,
} from 'lucide-react';
import { scheduledReportsApi } from '@/api/notification-settings';
import { projectsApi } from '@/api/projects';
import type {
  ScheduledReport,
  ReportExecution,
  ReportFrequency,
  ReportType,
  ReportFormat,
  ExecutionStatus,
} from '@/types/notifications';

const FREQUENCY_LABELS: Record<ReportFrequency, string> = {
  DAILY: 'Daily',
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
};

const FREQUENCY_COLORS: Record<ReportFrequency, string> = {
  DAILY: 'bg-blue-50 text-blue-700 border-blue-100',
  WEEKLY: 'bg-purple-50 text-purple-700 border-purple-100',
  MONTHLY: 'bg-green-50 text-green-700 border-green-100',
};

const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  QUALITY_SUMMARY: 'Quality Summary',
  TEST_TRENDS: 'Test Trends',
  FLAKY_REPORT: 'Flaky Report',
  DEFECT_ANALYSIS: 'Defect Analysis',
};

const STATUS_STYLES: Record<ExecutionStatus, string> = {
  COMPLETED: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
  RUNNING: 'bg-blue-100 text-blue-700',
  PENDING: 'bg-gray-100 text-gray-600',
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

interface ReportCardProps {
  report: ScheduledReport;
  executions: ReportExecution[];
}

function ReportCard({ report, executions }: ReportCardProps) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [runMsg, setRunMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const showMessage = (setter: (m: string) => void, msg: string) => {
    setter(msg);
    setTimeout(() => setter(''), 4000);
  };

  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) => scheduledReportsApi.update(report.id, { enabled }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['scheduled-reports'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => scheduledReportsApi.delete(report.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['scheduled-reports'] }),
    onError: () => showMessage(setErrorMsg, 'Failed to delete report.'),
  });

  const runNowMutation = useMutation({
    mutationFn: () => scheduledReportsApi.runNow(report.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-executions'] });
      showMessage(setRunMsg, 'Report queued successfully.');
    },
    onError: () => showMessage(setErrorMsg, 'Failed to queue report run.'),
  });

  const downloadMutation = useMutation({
    mutationFn: (executionId: string) => scheduledReportsApi.downloadReport(executionId),
    onSuccess: (response, executionId) => {
      const execution = executions.find(e => e.id === executionId);
      const fileName = execution?.fileName ?? `report-${executionId}.${report.format.toLowerCase()}`;
      downloadBlob(response.data as Blob, fileName);
    },
    onError: () => showMessage(setErrorMsg, 'Failed to download report.'),
  });

  const myExecutions = executions
    .filter(e => e.scheduledReportId === report.id)
    .slice(0, 5);

  return (
    <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-5">
      {/* Card header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-[var(--oqh-text)] truncate">
              {report.reportName}
            </h3>
            <span
              className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border ${FREQUENCY_COLORS[report.frequency]}`}
            >
              {FREQUENCY_LABELS[report.frequency]}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-600">
              {report.format}
            </span>
          </div>
          <p className="text-xs text-[var(--oqh-text-muted)] mt-1">
            {REPORT_TYPE_LABELS[report.reportType]} &bull;{' '}
            {report.projectName ?? 'All projects'}
          </p>
          {report.nextRunAt && (
            <p className="text-xs text-[var(--oqh-text-muted)] mt-0.5">
              Next run: {new Date(report.nextRunAt).toLocaleString()}
            </p>
          )}
        </div>

        {/* Enabled toggle */}
        <label className="flex items-center gap-1.5 cursor-pointer select-none shrink-0 mt-0.5">
          <div className="relative">
            <input
              type="checkbox"
              className="sr-only"
              checked={report.enabled}
              onChange={e => toggleMutation.mutate(e.target.checked)}
            />
            <div
              className={`w-8 h-4 rounded-full transition-colors ${
                report.enabled ? 'bg-[var(--oqh-blue)]' : 'bg-gray-300'
              }`}
            />
            <div
              className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${
                report.enabled ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </div>
        </label>
      </div>

      {/* Delivery info */}
      {(report.sendEmail || report.sendSlack) && (
        <div className="flex gap-2 mt-3">
          {report.sendEmail && (
            <span className="px-2 py-0.5 text-xs rounded border border-[var(--oqh-border)] text-[var(--oqh-text-muted)]">
              Email
            </span>
          )}
          {report.sendSlack && (
            <span className="px-2 py-0.5 text-xs rounded border border-[var(--oqh-border)] text-[var(--oqh-text-muted)]">
              Slack
            </span>
          )}
        </div>
      )}

      {/* Feedback messages */}
      {runMsg && (
        <p className="mt-3 text-xs text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
          {runMsg}
        </p>
      )}
      {errorMsg && (
        <p className="mt-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
          {errorMsg}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 mt-4">
        <button
          onClick={() => runNowMutation.mutate()}
          disabled={runNowMutation.isPending}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 transition-colors"
        >
          <Play className="h-3 w-3" />
          {runNowMutation.isPending ? 'Queuing…' : 'Run Now'}
        </button>
        <button
          onClick={() => setExpanded(v => !v)}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text-muted)] hover:bg-[#F7F9FC] transition-colors"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-3 w-3" /> Hide history
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" /> Show history
            </>
          )}
        </button>
        <div className="flex-1" />
        <button
          onClick={() => deleteMutation.mutate()}
          disabled={deleteMutation.isPending}
          className="p-1.5 text-[var(--oqh-text-muted)] hover:text-red-600 hover:bg-red-50 rounded transition-colors"
          title="Delete report"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Execution history */}
      {expanded && (
        <div className="mt-4 border-t border-[var(--oqh-border)] pt-3 space-y-2">
          <p className="text-xs font-medium text-[var(--oqh-text-muted)]">
            Recent executions
          </p>
          {myExecutions.length === 0 ? (
            <p className="text-xs text-[var(--oqh-text-muted)]">No executions yet.</p>
          ) : (
            myExecutions.map(exec => (
              <div
                key={exec.id}
                className="flex items-center justify-between gap-3 py-1.5 px-2 rounded hover:bg-[#F7F9FC]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${STATUS_STYLES[exec.status]}`}
                  >
                    {exec.status}
                  </span>
                  <span className="text-xs text-[var(--oqh-text-muted)] truncate">
                    {exec.generatedAt
                      ? new Date(exec.generatedAt).toLocaleString()
                      : new Date(exec.createdAt).toLocaleString()}
                  </span>
                  {exec.fileSize !== null && (
                    <span className="text-xs text-[var(--oqh-text-muted)]">
                      {formatFileSize(exec.fileSize)}
                    </span>
                  )}
                  {exec.errorMessage && (
                    <span
                      className="text-xs text-red-600 truncate max-w-[180px]"
                      title={exec.errorMessage}
                    >
                      {exec.errorMessage}
                    </span>
                  )}
                </div>
                {exec.status === 'COMPLETED' && exec.fileName && (
                  <button
                    onClick={() => downloadMutation.mutate(exec.id)}
                    disabled={downloadMutation.isPending}
                    className="shrink-0 p-1 text-[var(--oqh-blue)] hover:bg-blue-50 rounded transition-colors disabled:opacity-50"
                    title="Download report"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface ReportFormState {
  reportName: string;
  projectId: string;
  frequency: ReportFrequency;
  reportType: ReportType;
  format: ReportFormat;
  sendEmail: boolean;
  sendSlack: boolean;
}

const DEFAULT_REPORT_FORM: ReportFormState = {
  reportName: '',
  projectId: '',
  frequency: 'WEEKLY',
  reportType: 'QUALITY_SUMMARY',
  format: 'PDF',
  sendEmail: true,
  sendSlack: false,
};

interface NewReportModalProps {
  onClose: () => void;
}

function NewReportModal({ onClose }: NewReportModalProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ReportFormState>(DEFAULT_REPORT_FORM);
  const [errorMsg, setErrorMsg] = useState('');

  const { data: projectsPage } = useQuery({
    queryKey: ['projects', 'all-for-reports'],
    queryFn: () => projectsApi.getAll(0, 100),
  });
  const projects = projectsPage?.content ?? [];

  const createMutation = useMutation({
    mutationFn: () =>
      scheduledReportsApi.create({
        reportName: form.reportName,
        projectId: form.projectId || undefined,
        frequency: form.frequency,
        reportType: form.reportType,
        format: form.format,
        sendEmail: form.sendEmail,
        sendSlack: form.sendSlack,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-reports'] });
      onClose();
    },
    onError: () => {
      setErrorMsg('Failed to create report. Please check your input and try again.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.reportName.trim()) {
      setErrorMsg('Report name is required.');
      return;
    }
    setErrorMsg('');
    createMutation.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-[var(--oqh-text)] mb-4">
          New Scheduled Report
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Report name */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
              Report Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.reportName}
              onChange={e => setForm(prev => ({ ...prev, reportName: e.target.value }))}
              placeholder="Weekly quality summary"
              className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
            />
          </div>

          {/* Project */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
              Project (optional)
            </label>
            <select
              value={form.projectId}
              onChange={e => setForm(prev => ({ ...prev, projectId: e.target.value }))}
              className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
            >
              <option value="">All projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Frequency */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-2">
              Frequency
            </label>
            <div className="flex gap-3">
              {(['DAILY', 'WEEKLY', 'MONTHLY'] as ReportFrequency[]).map(f => (
                <label key={f} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="frequency"
                    value={f}
                    checked={form.frequency === f}
                    onChange={() => setForm(prev => ({ ...prev, frequency: f }))}
                    className="accent-[var(--oqh-blue)]"
                  />
                  <span className="text-sm text-[var(--oqh-text)]">{FREQUENCY_LABELS[f]}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Report type */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
              Report Type
            </label>
            <select
              value={form.reportType}
              onChange={e =>
                setForm(prev => ({ ...prev, reportType: e.target.value as ReportType }))
              }
              className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
            >
              {(Object.keys(REPORT_TYPE_LABELS) as ReportType[]).map(rt => (
                <option key={rt} value={rt}>
                  {REPORT_TYPE_LABELS[rt]}
                </option>
              ))}
            </select>
          </div>

          {/* Format */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-2">
              Format
            </label>
            <div className="flex gap-4">
              {(['PDF', 'CSV'] as ReportFormat[]).map(f => (
                <label key={f} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="format"
                    value={f}
                    checked={form.format === f}
                    onChange={() => setForm(prev => ({ ...prev, format: f }))}
                    className="accent-[var(--oqh-blue)]"
                  />
                  <span className="text-sm text-[var(--oqh-text)]">{f}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Delivery toggles */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-2">
              Deliver via
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.sendEmail}
                  onChange={e => setForm(prev => ({ ...prev, sendEmail: e.target.checked }))}
                  className="w-3.5 h-3.5 rounded accent-[var(--oqh-blue)]"
                />
                <span className="text-sm text-[var(--oqh-text)]">Email</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.sendSlack}
                  onChange={e => setForm(prev => ({ ...prev, sendSlack: e.target.checked }))}
                  className="w-3.5 h-3.5 rounded accent-[var(--oqh-blue)]"
                />
                <span className="text-sm text-[var(--oqh-text)]">Slack</span>
              </label>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-sm border border-[var(--oqh-border)] rounded-md text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-1.5 text-sm font-medium rounded-md bg-[var(--oqh-blue)] text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {createMutation.isPending ? 'Creating…' : 'Create Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ScheduledReportsPage() {
  const [modalOpen, setModalOpen] = useState(false);

  const { data: reportsPage, isLoading } = useQuery({
    queryKey: ['scheduled-reports'],
    queryFn: () => scheduledReportsApi.getAll(),
  });

  const { data: executionsPage } = useQuery({
    queryKey: ['report-executions'],
    queryFn: () => scheduledReportsApi.getExecutions(),
  });

  const reports = reportsPage?.content ?? [];
  const executions = executionsPage?.content ?? [];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
            <FileText className="h-6 w-6 text-[var(--oqh-blue)]" />
            Scheduled Reports
          </h1>
          <p className="text-sm text-[var(--oqh-text-muted)] mt-1">
            Automate quality report generation and delivery.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-[var(--oqh-blue)] text-white hover:opacity-90 transition-opacity"
        >
          <Plus className="h-4 w-4" />
          New Report
        </button>
      </div>

      {/* Report cards */}
      {isLoading ? (
        <div className="py-16 text-center text-sm text-[var(--oqh-text-muted)]">Loading…</div>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-lg border border-[var(--oqh-border)] py-16 text-center space-y-2">
          <FileText className="h-10 w-10 mx-auto text-gray-300" />
          <p className="text-sm font-medium text-[var(--oqh-text)]">
            No scheduled reports configured.
          </p>
          <p className="text-xs text-[var(--oqh-text-muted)]">
            Create a report to automatically receive quality summaries.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {reports.map(report => (
            <ReportCard key={report.id} report={report} executions={executions} />
          ))}
        </div>
      )}

      {modalOpen && <NewReportModal onClose={() => setModalOpen(false)} />}
    </div>
  );
}
