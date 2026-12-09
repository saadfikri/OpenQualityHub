-- V8: Notification channels, alert rules, alert events, scheduled reports, report executions

-- notification_channels: per-user delivery channels
CREATE TABLE notification_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel_type VARCHAR(20) NOT NULL,
    email_address VARCHAR(255),
    slack_webhook_url VARCHAR(500),
    teams_webhook_url VARCHAR(500),
    event_types JSONB NOT NULL DEFAULT '[]',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_channel_type CHECK (channel_type IN ('EMAIL','SLACK','TEAMS'))
);
CREATE INDEX idx_notification_channels_user ON notification_channels(user_id, enabled) WHERE is_deleted = FALSE;

-- alert_rules: threshold-based alerting rules
CREATE TABLE alert_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    rule_name VARCHAR(255) NOT NULL,
    metric_type VARCHAR(50) NOT NULL,
    operator VARCHAR(10) NOT NULL,
    threshold NUMERIC(8,2) NOT NULL,
    notify_channels JSONB NOT NULL DEFAULT '["EMAIL"]',
    cooldown_minutes INTEGER NOT NULL DEFAULT 60,
    last_triggered_at TIMESTAMPTZ,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_metric_type CHECK (metric_type IN ('PASS_RATE','FLAKY_COUNT','OPEN_REGRESSIONS','OPEN_DEFECTS')),
    CONSTRAINT chk_operator CHECK (operator IN ('LT','GT','LTE','GTE'))
);
CREATE INDEX idx_alert_rules_project ON alert_rules(project_id, enabled) WHERE is_deleted = FALSE;
CREATE INDEX idx_alert_rules_user ON alert_rules(user_id) WHERE is_deleted = FALSE;

-- alert_events: fired alert history
CREATE TABLE alert_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id UUID NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    metric_type VARCHAR(50) NOT NULL,
    actual_value NUMERIC(8,2) NOT NULL,
    threshold NUMERIC(8,2) NOT NULL,
    message TEXT,
    channels_notified JSONB NOT NULL DEFAULT '[]',
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_alert_events_rule ON alert_events(rule_id, triggered_at DESC) WHERE is_deleted = FALSE;
CREATE INDEX idx_alert_events_project ON alert_events(project_id, triggered_at DESC) WHERE is_deleted = FALSE;

-- scheduled_reports: recurring report delivery configuration
CREATE TABLE scheduled_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    report_name VARCHAR(255) NOT NULL,
    frequency VARCHAR(20) NOT NULL,
    cron_expression VARCHAR(100) NOT NULL,
    report_type VARCHAR(50) NOT NULL,
    format VARCHAR(10) NOT NULL DEFAULT 'PDF',
    send_email BOOLEAN NOT NULL DEFAULT TRUE,
    send_slack BOOLEAN NOT NULL DEFAULT FALSE,
    next_run_at TIMESTAMPTZ,
    last_run_at TIMESTAMPTZ,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_frequency CHECK (frequency IN ('DAILY','WEEKLY','MONTHLY')),
    CONSTRAINT chk_report_type CHECK (report_type IN ('QUALITY_SUMMARY','TEST_TRENDS','FLAKY_REPORT','DEFECT_ANALYSIS')),
    CONSTRAINT chk_format CHECK (format IN ('PDF','CSV'))
);
CREATE INDEX idx_scheduled_reports_next_run ON scheduled_reports(next_run_at) WHERE enabled = TRUE AND is_deleted = FALSE;
CREATE INDEX idx_scheduled_reports_user ON scheduled_reports(user_id) WHERE is_deleted = FALSE;

-- report_executions: individual report generation runs
CREATE TABLE report_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheduled_report_id UUID REFERENCES scheduled_reports(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    report_type VARCHAR(50) NOT NULL,
    format VARCHAR(10) NOT NULL DEFAULT 'PDF',
    file_name VARCHAR(255),
    file_size BIGINT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    error_message TEXT,
    report_data BYTEA,
    generated_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_exec_status CHECK (status IN ('PENDING','RUNNING','COMPLETED','FAILED'))
);
CREATE INDEX idx_report_executions_user ON report_executions(user_id, generated_at DESC) WHERE is_deleted = FALSE;
CREATE INDEX idx_report_executions_scheduled ON report_executions(scheduled_report_id) WHERE is_deleted = FALSE AND scheduled_report_id IS NOT NULL;
