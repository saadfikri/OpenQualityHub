import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Mail, MessageSquare, Layers } from 'lucide-react';
import { notificationChannelsApi } from '@/api/notification-settings';
import type { ChannelType, EventType, NotificationChannel } from '@/types/notifications';

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  TEST_RUN_COMPLETED: 'Test run completed',
  ALERT_TRIGGERED: 'Alert triggered',
  RELEASE_GATE_FAILED: 'Release gate failed',
  SLA_BREACH: 'SLA breach',
  REPORT_READY: 'Report ready',
};

const ALL_EVENT_TYPES: EventType[] = [
  'TEST_RUN_COMPLETED',
  'ALERT_TRIGGERED',
  'RELEASE_GATE_FAILED',
  'SLA_BREACH',
  'REPORT_READY',
];

function StatusBadge({ channel }: { channel: NotificationChannel | undefined }) {
  if (!channel) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 text-gray-500">
        Not configured
      </span>
    );
  }
  if (channel.enabled) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-700">
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-orange-100 text-orange-700">
      Disabled
    </span>
  );
}

interface ChannelCardProps {
  channelType: ChannelType;
  existing: NotificationChannel | undefined;
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  description: string;
  fieldLabel: string;
  fieldPlaceholder: string;
  fieldKey: 'emailAddress' | 'slackWebhookUrl' | 'teamsWebhookUrl';
  maskedValue: string | null;
}

function ChannelCard({
  channelType,
  existing,
  icon,
  iconBg,
  title,
  description,
  fieldLabel,
  fieldPlaceholder,
  fieldKey,
  maskedValue,
}: ChannelCardProps) {
  const queryClient = useQueryClient();

  const [fieldValue, setFieldValue] = useState('');
  const [enabled, setEnabled] = useState(existing?.enabled ?? true);
  const [selectedEvents, setSelectedEvents] = useState<EventType[]>(
    existing?.eventTypes ?? ALL_EVENT_TYPES,
  );
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [testMsg, setTestMsg] = useState('');

  // Keep enabled/selectedEvents in sync when server data arrives after mount.
  useEffect(() => {
    if (existing) {
      setEnabled(existing.enabled);
      setSelectedEvents(existing.eventTypes ?? ALL_EVENT_TYPES);
    }
  }, [existing?.id]);

  // Avoid timer leaks: cancel pending clearance when the component unmounts.
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const showMessage = (setter: (m: string) => void, msg: string) => {
    setter(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setter(''), 4000);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      if (existing) {
        const payload: Parameters<typeof notificationChannelsApi.update>[1] = {
          enabled,
          eventTypes: selectedEvents,
        };
        if (fieldValue.trim()) {
          (payload as Record<string, unknown>)[fieldKey] = fieldValue.trim();
        }
        return notificationChannelsApi.update(existing.id, payload);
      }
      const createPayload: Parameters<typeof notificationChannelsApi.create>[0] = {
        channelType,
        eventTypes: selectedEvents,
      };
      if (fieldValue.trim()) {
        (createPayload as Record<string, unknown>)[fieldKey] = fieldValue.trim();
      }
      return notificationChannelsApi.create(createPayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-channels'] });
      setFieldValue('');
      showMessage(setSuccessMsg, 'Channel saved successfully.');
    },
    onError: () => {
      showMessage(setErrorMsg, 'Failed to save channel. Please try again.');
    },
  });

  const testMutation = useMutation({
    mutationFn: () => {
      if (!existing) return Promise.reject(new Error('Channel not saved yet'));
      return notificationChannelsApi.test(existing.id);
    },
    onSuccess: () => {
      showMessage(setTestMsg, 'Test notification sent successfully.');
    },
    onError: () => {
      showMessage(setErrorMsg, 'Test notification failed. Check your configuration.');
    },
  });

  const toggleEvent = (evt: EventType) => {
    setSelectedEvents(prev =>
      prev.includes(evt) ? prev.filter(e => e !== evt) : [...prev, evt],
    );
  };

  return (
    <div className="bg-white rounded-lg border border-[var(--oqh-border)] p-5 flex flex-col gap-4">
      {/* Card header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${iconBg}`}>{icon}</div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--oqh-text)]">{title}</h3>
              <StatusBadge channel={existing} />
            </div>
            <p className="text-xs text-[var(--oqh-text-muted)] mt-0.5">{description}</p>
          </div>
        </div>
        {/* Enabled toggle */}
        <label className="flex items-center gap-2 cursor-pointer select-none shrink-0">
          <span className="text-xs text-[var(--oqh-text-muted)]">
            {enabled ? 'On' : 'Off'}
          </span>
          <div className="relative">
            <input
              type="checkbox"
              className="sr-only"
              checked={enabled}
              onChange={e => setEnabled(e.target.checked)}
            />
            <div
              className={`w-9 h-5 rounded-full transition-colors ${
                enabled ? 'bg-[var(--oqh-blue)]' : 'bg-gray-300'
              }`}
            />
            <div
              className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                enabled ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </div>
        </label>
      </div>

      {/* Field input */}
      <div>
        <label className="block text-xs font-medium text-[var(--oqh-text-muted)] mb-1">
          {fieldLabel}
        </label>
        {maskedValue && !fieldValue && (
          <p className="text-xs text-[var(--oqh-text-muted)] mb-1 font-mono">
            Current: …{maskedValue}
          </p>
        )}
        <input
          type={channelType === 'EMAIL' ? 'email' : 'text'}
          value={fieldValue}
          onChange={e => setFieldValue(e.target.value)}
          placeholder={fieldPlaceholder}
          className="w-full text-sm border border-[var(--oqh-border)] rounded-md px-3 py-1.5 text-[var(--oqh-text)] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)] focus:border-transparent"
        />
      </div>

      {/* Event types */}
      <div>
        <p className="text-xs font-medium text-[var(--oqh-text-muted)] mb-2">Notify on</p>
        <div className="space-y-1.5">
          {ALL_EVENT_TYPES.map(evt => (
            <label key={evt} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedEvents.includes(evt)}
                onChange={() => toggleEvent(evt)}
                className="w-3.5 h-3.5 rounded accent-[var(--oqh-blue)]"
              />
              <span className="text-xs text-[var(--oqh-text)]">{EVENT_TYPE_LABELS[evt]}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Feedback messages */}
      {successMsg && (
        <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
          {successMsg}
        </p>
      )}
      {errorMsg && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
          {errorMsg}
        </p>
      )}
      {testMsg && (
        <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded px-3 py-2">
          {testMsg}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="flex-1 py-1.5 px-4 text-sm font-medium rounded-md bg-[var(--oqh-blue)] text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {saveMutation.isPending ? 'Saving…' : 'Save'}
        </button>
        {existing && existing.enabled && (
          <button
            onClick={() => testMutation.mutate()}
            disabled={testMutation.isPending}
            className="py-1.5 px-4 text-sm font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 transition-colors"
          >
            {testMutation.isPending ? 'Sending…' : 'Send Test'}
          </button>
        )}
      </div>
    </div>
  );
}

export function NotificationSettingsPage() {
  const { data: channels = [] } = useQuery({
    queryKey: ['notification-channels'],
    queryFn: () => notificationChannelsApi.getAll(),
  });

  const emailChannel = channels.find(c => c.channelType === 'EMAIL');
  const slackChannel = channels.find(c => c.channelType === 'SLACK');
  const teamsChannel = channels.find(c => c.channelType === 'TEAMS');

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
          <Bell className="h-6 w-6 text-[var(--oqh-blue)]" />
          Notification Channels
        </h1>
        <p className="text-sm text-[var(--oqh-text-muted)] mt-1">
          Configure where and when Open Quality Hub sends notifications.
        </p>
      </div>

      {/* Channel cards — 3-col on large, 1-col on small */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChannelCard
          key={emailChannel?.id ?? 'email-new'}
          channelType="EMAIL"
          existing={emailChannel}
          iconBg="bg-blue-50"
          icon={<Mail className="h-5 w-5 text-blue-600" />}
          title="Email"
          description="Send notifications to a specific email address."
          fieldLabel="Email address"
          fieldPlaceholder="alerts@example.com"
          fieldKey="emailAddress"
          maskedValue={emailChannel?.emailAddress ?? null}
        />
        <ChannelCard
          key={slackChannel?.id ?? 'slack-new'}
          channelType="SLACK"
          existing={slackChannel}
          iconBg="bg-green-50"
          icon={<MessageSquare className="h-5 w-5 text-green-600" />}
          title="Slack"
          description="Post notifications to a Slack channel via incoming webhook."
          fieldLabel="Incoming webhook URL"
          fieldPlaceholder="https://hooks.slack.com/services/…"
          fieldKey="slackWebhookUrl"
          maskedValue={slackChannel?.slackWebhookUrl ?? null}
        />
        <ChannelCard
          key={teamsChannel?.id ?? 'teams-new'}
          channelType="TEAMS"
          existing={teamsChannel}
          iconBg="bg-purple-50"
          icon={<Layers className="h-5 w-5 text-purple-600" />}
          title="Microsoft Teams"
          description="Post notifications to a Teams channel via incoming webhook."
          fieldLabel="Incoming webhook URL"
          fieldPlaceholder="https://outlook.office.com/webhook/…"
          fieldKey="teamsWebhookUrl"
          maskedValue={teamsChannel?.teamsWebhookUrl ?? null}
        />
      </div>
    </div>
  );
}
