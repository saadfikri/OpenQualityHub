import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BellRing, Plus, Pencil, Trash2 } from 'lucide-react';
import { alertRulesApi } from '@/api/notification-settings';
import { projectsApi } from '@/api/projects';
import type { AlertRule, ChannelType, MetricType, Operator } from '@/types/notifications';

const METRIC_LABELS: Record<MetricType, string> = {
  PASS_RATE: 'Pass Rate',
  FLAKY_COUNT: 'Flaky Count',
  OPEN_REGRESSIONS: 'Open Regressions',
  OPEN_DEFECTS: 'Open Defects',
};

const OPERATOR_LABELS: Record<Operator, string> = {
  LT: '<',
  GT: '>',
  LTE: '≤',
  GTE: '≥',
};

function formatCondition(metricType: string, operator: string, threshold: number): string {
  const metric =
    METRIC_LABELS[metricType as MetricType] ?? metricType;
  const op = OPERATOR_LABELS[operator as Operator] ?? operator;
  const suffix = metricType === 'PASS_RATE' ? '%' : '';
  return `${metric} ${op} ${threshold}${suffix}`;
}

const CHANNEL_OPTIONS: { value: ChannelType; label: string }[] = [
  { value: 'EMAIL', label: 'Email' },
  { value: 'SLACK', label: 'Slack' },
  { value: 'TEAMS', label: 'Teams' },
];

interface FormState {
  projectId: string;
  ruleName: string;
  metricType: MetricType;
  operator: Operator;
  threshold: string;
  notifyChannels: ChannelType[];
  cooldownMinutes: string;
}

const DEFAULT_FORM: FormState = {
  projectId: '',
  ruleName: '',
  metricType: 'PASS_RATE',
  operator: 'LT',
  threshold: '80',
  notifyChannels: [],
  cooldownMinutes: '60',
};

interface RuleModalProps {
  editing: AlertRule | null;
  onClose: () => void;
}

function RuleModal({ editing, onClose }: RuleModalProps) {
  const queryClient = useQueryClient();

  const [form, setForm] = useState<FormState>(
    editing
      ? {
          projectId: editing.projectId,
          ruleName: editing.ruleName,
          metricType: editing.metricType,
          operator: editing.operator,
          threshold: String(editing.threshold),
          notifyChannels: editing.notifyChannels,
          cooldownMinutes: String(editing.cooldownMinutes),
        }
      : DEFAULT_FORM,
  );
  const [errorMsg, setErrorMsg] = useState('');

  const { data: projectsPage } = useQuery({
    queryKey: ['projects', 'all-for-alerts'],
    queryFn: () => projectsApi.getAll(0, 100),
  });
  const projects = projectsPage?.content ?? [];

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return alertRulesApi.update(editing.id, {
          projectId: form.projectId,
          ruleName: form.ruleName,
          metricType: form.metricType,
          operator: form.operator,
          threshold: Number(form.threshold),
          notifyChannels: form.notifyChannels,
          cooldownMinutes: Number(form.cooldownMinutes),
        });
      }
      return alertRulesApi.create({
        projectId: form.projectId,
        ruleName: form.ruleName,
        metricType: form.metricType,
        operator: form.operator,
        threshold: Number(form.threshold),
        notifyChannels: form.notifyChannels,
        cooldownMinutes: Number(form.cooldownMinutes),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-rules'] });
      onClose();
    },
    onError: () => {
      setErrorMsg('Failed to save rule. Please check your input and try again.');
    },
  });

  const toggleChannel = (ch: ChannelType) => {
    setForm(prev => ({
      ...prev,
      notifyChannels: prev.notifyChannels.includes(ch)
        ? prev.notifyChannels.filter(c => c !== ch)
        : [...prev.notifyChannels, ch],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.projectId || !form.ruleName.trim()) {
      setErrorMsg('Project and Rule Name are required.');
      return;
    }
    setErrorMsg('');
    saveMutation.mutate();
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
          {editing ? 'Edit Alert Rule' : 'New Alert Rule'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Project */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
              Project <span className="text-red-500">*</span>
            </label>
            <select
              value={form.projectId}
              onChange={e => setForm(prev => ({ ...prev, projectId: e.target.value }))}
              className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
            >
              <option value="">Select project…</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Rule name */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
              Rule Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.ruleName}
              onChange={e => setForm(prev => ({ ...prev, ruleName: e.target.value }))}
              placeholder="e.g. Low pass rate alert"
              className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
            />
          </div>

          {/* Metric + Operator + Threshold */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
                Metric
              </label>
              <select
                value={form.metricType}
                onChange={e =>
                  setForm(prev => ({ ...prev, metricType: e.target.value as MetricType }))
                }
                className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-2 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
              >
                {(Object.keys(METRIC_LABELS) as MetricType[]).map(m => (
                  <option key={m} value={m}>
                    {METRIC_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
                Operator
              </label>
              <select
                value={form.operator}
                onChange={e =>
                  setForm(prev => ({ ...prev, operator: e.target.value as Operator }))
                }
                className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-2 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
              >
                {(Object.keys(OPERATOR_LABELS) as Operator[]).map(op => (
                  <option key={op} value={op}>
                    {OPERATOR_LABELS[op]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
                Threshold
              </label>
              <input
                type="number"
                value={form.threshold}
                onChange={e => setForm(prev => ({ ...prev, threshold: e.target.value }))}
                min={0}
                step={1}
                className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-2 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
              />
            </div>
          </div>

          {/* Preview */}
          <div className="text-xs text-[var(--oqh-text-muted)] bg-[#F7F9FC] rounded px-3 py-2">
            Preview:{' '}
            <span className="font-semibold text-[var(--oqh-text)]">
              {formatCondition(form.metricType, form.operator, Number(form.threshold))}
            </span>
          </div>

          {/* Notify channels */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-2">
              Notify via
            </label>
            <div className="flex gap-4">
              {CHANNEL_OPTIONS.map(ch => (
                <label key={ch.value} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.notifyChannels.includes(ch.value)}
                    onChange={() => toggleChannel(ch.value)}
                    className="w-3.5 h-3.5 rounded accent-[var(--oqh-blue)]"
                  />
                  <span className="text-xs text-[var(--oqh-text)]">{ch.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Cooldown */}
          <div>
            <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
              Cooldown (minutes)
            </label>
            <input
              type="number"
              value={form.cooldownMinutes}
              onChange={e => setForm(prev => ({ ...prev, cooldownMinutes: e.target.value }))}
              min={1}
              step={1}
              className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
            />
            <p className="text-xs text-[var(--oqh-text-muted)] mt-1">
              Minimum time between repeated notifications for this rule.
            </p>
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
              disabled={saveMutation.isPending}
              className="px-4 py-1.5 text-sm font-medium rounded-md bg-[var(--oqh-blue)] text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {saveMutation.isPending ? 'Saving…' : 'Save Rule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AlertRulesPage() {
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const { data: rulesPage, isLoading } = useQuery({
    queryKey: ['alert-rules'],
    queryFn: () => alertRulesApi.getAll(),
  });

  const rules = rulesPage?.content ?? [];

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      alertRulesApi.update(id, { enabled }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['alert-rules'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => alertRulesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-rules'] });
      setDeleteConfirm(null);
    },
  });

  const openNew = () => {
    setEditingRule(null);
    setModalOpen(true);
  };

  const openEdit = (rule: AlertRule) => {
    setEditingRule(rule);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingRule(null);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
            <BellRing className="h-6 w-6 text-[var(--oqh-blue)]" />
            Alert Rules
          </h1>
          <p className="text-sm text-[var(--oqh-text-muted)] mt-1">
            Get notified when quality metrics cross thresholds.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-[var(--oqh-blue)] text-white hover:opacity-90 transition-opacity"
        >
          <Plus className="h-4 w-4" />
          New Rule
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-[var(--oqh-border)]">
        {isLoading ? (
          <div className="py-16 text-center text-sm text-[var(--oqh-text-muted)]">
            Loading…
          </div>
        ) : rules.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <BellRing className="h-10 w-10 mx-auto text-gray-300" />
            <p className="text-sm font-medium text-[var(--oqh-text)]">No alert rules configured.</p>
            <p className="text-xs text-[var(--oqh-text-muted)]">
              Create your first rule to get notified when metrics degrade.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--oqh-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wide">
                    Rule Name
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wide">
                    Project
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wide">
                    Condition
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wide">
                    Channels
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wide">
                    Last Triggered
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wide">
                    Status
                  </th>
                  <th className="py-3 px-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--oqh-border)]">
                {rules.map(rule => (
                  <tr key={rule.id} className="hover:bg-[#F7F9FC]">
                    <td className="py-3 px-4 font-medium text-[var(--oqh-text)]">
                      {rule.ruleName}
                    </td>
                    <td className="py-3 px-4 text-[var(--oqh-text-muted)]">
                      {rule.projectName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded bg-orange-50 text-orange-700 border border-orange-200">
                        {formatCondition(rule.metricType, rule.operator, rule.threshold)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {rule.notifyChannels.length === 0 ? (
                          <span className="text-xs text-[var(--oqh-text-muted)]">None</span>
                        ) : (
                          rule.notifyChannels.map(ch => (
                            <span
                              key={ch}
                              className="px-1.5 py-0.5 text-xs rounded bg-blue-50 text-blue-700 border border-blue-100"
                            >
                              {ch}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--oqh-text-muted)]">
                      {rule.lastTriggeredAt
                        ? new Date(rule.lastTriggeredAt).toLocaleString()
                        : 'Never'}
                    </td>
                    <td className="py-3 px-4">
                      {/* Toggle */}
                      <label className="flex items-center gap-1.5 cursor-pointer select-none">
                        <div className="relative">
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={rule.enabled}
                            onChange={e =>
                              toggleMutation.mutate({ id: rule.id, enabled: e.target.checked })
                            }
                          />
                          <div
                            className={`w-8 h-4 rounded-full transition-colors ${
                              rule.enabled ? 'bg-[var(--oqh-blue)]' : 'bg-gray-300'
                            }`}
                          />
                          <div
                            className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${
                              rule.enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </div>
                        <span className="text-xs text-[var(--oqh-text-muted)]">
                          {rule.enabled ? 'On' : 'Off'}
                        </span>
                      </label>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => openEdit(rule)}
                          className="p-1.5 text-[var(--oqh-text-muted)] hover:text-[var(--oqh-text)] hover:bg-[#F7F9FC] rounded transition-colors"
                          title="Edit rule"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(rule.id)}
                          className="p-1.5 text-[var(--oqh-text-muted)] hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete rule"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New/Edit modal */}
      {modalOpen && <RuleModal key={editingRule?.id ?? 'new'} editing={editingRule} onClose={closeModal} />}

      {/* Delete confirm modal */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-[var(--oqh-text)]">Delete Alert Rule</h2>
            <p className="text-sm text-[var(--oqh-text-muted)]">
              Are you sure you want to delete this rule? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-1.5 text-sm border border-[var(--oqh-border)] rounded-md text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm)}
                disabled={deleteMutation.isPending}
                className="px-4 py-1.5 text-sm font-medium rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
