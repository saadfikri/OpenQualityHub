-- V7: Test duration baselines, duration regressions, dashboard widgets, dashboard layouts

-- test_duration_baselines: computed baseline per test identity
CREATE TABLE test_duration_baselines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_identity_id UUID NOT NULL UNIQUE REFERENCES test_identities(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    baseline_p50_ms BIGINT NOT NULL,
    baseline_p95_ms BIGINT NOT NULL,
    baseline_p99_ms BIGINT,
    baseline_stddev_ms BIGINT,
    calculated_from_executions INTEGER NOT NULL DEFAULT 0,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_duration_baselines_project ON test_duration_baselines(project_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_duration_baselines_identity ON test_duration_baselines(test_identity_id) WHERE is_deleted = FALSE;

-- test_duration_regressions: detected slowdown events
CREATE TABLE test_duration_regressions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_identity_id UUID NOT NULL REFERENCES test_identities(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    regression_type VARCHAR(50) NOT NULL,
    baseline_ms BIGINT NOT NULL,
    current_ms BIGINT NOT NULL,
    deviation_percent NUMERIC(6,2) NOT NULL,
    threshold_percent NUMERIC(6,2) NOT NULL,
    consecutive_slow_runs INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_regression_type CHECK (regression_type IN ('P50_REGRESSION','P95_REGRESSION','OUTLIER')),
    CONSTRAINT chk_regression_status CHECK (status IN ('OPEN','ACKNOWLEDGED','RESOLVED'))
);
CREATE INDEX idx_regression_identity ON test_duration_regressions(test_identity_id, detected_at DESC) WHERE is_deleted = FALSE;
CREATE INDEX idx_regression_project ON test_duration_regressions(project_id, detected_at DESC) WHERE is_deleted = FALSE;
CREATE INDEX idx_regression_status ON test_duration_regressions(status) WHERE status IN ('OPEN','ACKNOWLEDGED') AND is_deleted = FALSE;

-- dashboard_widgets: per-user drag & drop widgets
CREATE TABLE dashboard_widgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    widget_type VARCHAR(100) NOT NULL,
    widget_title VARCHAR(255),
    config JSONB NOT NULL DEFAULT '{}',
    grid_x INTEGER NOT NULL DEFAULT 0,
    grid_y INTEGER NOT NULL DEFAULT 0,
    grid_width INTEGER NOT NULL DEFAULT 4,
    grid_height INTEGER NOT NULL DEFAULT 3,
    is_visible BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    refresh_interval_sec INTEGER NOT NULL DEFAULT 300,
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_widget_grid_w CHECK (grid_width BETWEEN 1 AND 12),
    CONSTRAINT chk_widget_grid_h CHECK (grid_height BETWEEN 1 AND 6)
);
CREATE INDEX idx_dashboard_widgets_user ON dashboard_widgets(user_id, is_visible) WHERE is_deleted = FALSE;
CREATE INDEX idx_dashboard_widgets_project ON dashboard_widgets(project_id) WHERE is_deleted = FALSE;

-- dashboard_layouts: saved layout snapshots
CREATE TABLE dashboard_layouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    layout_name VARCHAR(255) NOT NULL,
    layout_config JSONB NOT NULL DEFAULT '[]',
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    version BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_dashboard_layouts_default ON dashboard_layouts(user_id, is_default) WHERE is_default = TRUE AND is_deleted = FALSE;
CREATE INDEX idx_dashboard_layouts_user ON dashboard_layouts(user_id) WHERE is_deleted = FALSE;
