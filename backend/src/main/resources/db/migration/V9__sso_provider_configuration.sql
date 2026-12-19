-- V9: SSO provider configuration (SAML 2.0 + OIDC)

-- Make password_hash nullable for SSO-only users
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- Add SSO tracking columns to users
ALTER TABLE users ADD COLUMN auth_method VARCHAR(20) NOT NULL DEFAULT 'LOCAL';
ALTER TABLE users ADD COLUMN sso_provider_id VARCHAR(255);
ALTER TABLE users ADD COLUMN sso_subject_id VARCHAR(255);

ALTER TABLE users ADD CONSTRAINT chk_users_auth_method
    CHECK (auth_method IN ('LOCAL', 'OIDC', 'SAML'));

CREATE UNIQUE INDEX uq_users_sso_provider_subject
    ON users(sso_provider_id, sso_subject_id)
    WHERE sso_provider_id IS NOT NULL AND is_deleted = FALSE;

-- SSO provider configurations per organization
CREATE TABLE sso_provider_configurations (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id        UUID NOT NULL REFERENCES organizations(id),
    name                   VARCHAR(200) NOT NULL,
    protocol               VARCHAR(10) NOT NULL,
    provider_type          VARCHAR(50) NOT NULL,
    registration_id        VARCHAR(100) NOT NULL,
    enabled                BOOLEAN NOT NULL DEFAULT FALSE,

    -- OIDC fields
    client_id              VARCHAR(500),
    client_secret          VARCHAR(2000),
    issuer_uri             VARCHAR(1000),
    authorization_uri      VARCHAR(1000),
    token_uri              VARCHAR(1000),
    jwk_set_uri            VARCHAR(1000),
    user_info_uri          VARCHAR(1000),
    scopes                 VARCHAR(500) DEFAULT 'openid,profile,email',

    -- SAML fields
    entity_id              VARCHAR(1000),
    sso_url                VARCHAR(1000),
    certificate            TEXT,
    metadata_url           VARCHAR(1000),
    sign_requests          BOOLEAN DEFAULT TRUE,
    want_assertions_signed BOOLEAN DEFAULT TRUE,

    -- Attribute mapping
    attribute_mapping      JSONB NOT NULL DEFAULT '{"email":"email","firstName":"given_name","lastName":"family_name"}',

    -- Provisioning
    default_role_name      VARCHAR(100) DEFAULT 'QA_ENGINEER',
    auto_provision         BOOLEAN NOT NULL DEFAULT TRUE,

    -- SP keys for SAML (stored encrypted)
    sp_private_key         TEXT,
    sp_certificate         TEXT,

    -- Audit columns (BaseEntity pattern)
    version                BIGINT NOT NULL DEFAULT 0,
    is_deleted             BOOLEAN NOT NULL DEFAULT FALSE,
    created_by             VARCHAR(255),
    updated_by             VARCHAR(255),
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_sso_protocol CHECK (protocol IN ('OIDC', 'SAML')),
    CONSTRAINT chk_sso_provider_type CHECK (provider_type IN ('GOOGLE', 'AZURE_AD', 'OKTA', 'KEYCLOAK', 'ONELOGIN', 'GENERIC')),
    CONSTRAINT uq_sso_registration_id UNIQUE (registration_id)
);

CREATE INDEX idx_sso_configs_org ON sso_provider_configurations(organization_id, enabled) WHERE is_deleted = FALSE;
CREATE INDEX idx_sso_configs_registration ON sso_provider_configurations(registration_id) WHERE is_deleted = FALSE AND enabled = TRUE;

-- SSO permissions
INSERT INTO permissions (id, name, description, module, created_at) VALUES
    (gen_random_uuid(), 'SSO_READ', 'View SSO provider configurations', 'SSO', now()),
    (gen_random_uuid(), 'SSO_WRITE', 'Create and manage SSO provider configurations', 'SSO', now());

-- Grant SSO permissions to ADMIN system role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'ADMIN' AND r.is_system = TRUE AND p.module = 'SSO';
