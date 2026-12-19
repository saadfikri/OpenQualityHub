import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ssoApi, type SsoProvider, type CreateSsoProviderRequest } from '@/api/sso';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const PROVIDER_TYPES = ['GOOGLE', 'AZURE_AD', 'OKTA', 'KEYCLOAK', 'ONELOGIN', 'GENERIC'] as const;

export function SsoSettingsPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const { data: providers = [], isLoading } = useQuery({
    queryKey: ['sso-providers'],
    queryFn: ssoApi.getProviders,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      ssoApi.toggleProvider(id, enabled),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sso-providers'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ssoApi.deleteProvider(id),
    onSuccess: () => {
      setDeleteConfirm(null);
      queryClient.invalidateQueries({ queryKey: ['sso-providers'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)]">SSO Providers</h1>
          <p className="text-sm text-[var(--oqh-text-muted)] mt-1">
            Configure OIDC and SAML 2.0 single sign-on providers for your organization
          </p>
        </div>
        <Button onClick={() => { setShowCreate(true); setEditId(null); }}>
          Add Provider
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-sm text-[var(--oqh-text-muted)]">Loading...</div>
      ) : providers.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-[var(--oqh-text-muted)]">No SSO providers configured yet.</p>
          <Button className="mt-4" onClick={() => setShowCreate(true)}>Configure your first provider</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {providers.map((provider) => (
            <div key={provider.id} className="bg-white rounded-xl border border-[var(--oqh-border)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    provider.protocol === 'OIDC'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-purple-50 text-purple-700'
                  }`}>
                    {provider.protocol}
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--oqh-text)]">{provider.name}</h3>
                  <span className="text-xs text-[var(--oqh-text-muted)]">{provider.providerType}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleMutation.mutate({ id: provider.id, enabled: !provider.enabled })}
                    disabled={toggleMutation.isPending}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                      provider.enabled ? 'bg-green-500' : 'bg-gray-300'
                    }`}
                    aria-label={`${provider.enabled ? 'Disable' : 'Enable'} ${provider.name}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      provider.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                  <button
                    onClick={() => setEditId(provider.id)}
                    className="text-xs text-[var(--oqh-blue)] hover:underline focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1"
                  >
                    Edit
                  </button>
                  {deleteConfirm === provider.id ? (
                    <span className="flex items-center gap-1">
                      <button
                        onClick={() => deleteMutation.mutate(provider.id)}
                        disabled={deleteMutation.isPending}
                        className="text-xs text-white bg-red-500 hover:bg-red-600 rounded px-2 py-0.5 disabled:opacity-50"
                      >
                        {deleteMutation.isPending ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="text-xs text-[var(--oqh-text-muted)] hover:underline"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(provider.id)}
                      className="text-xs text-red-500 hover:underline focus:outline-none focus:ring-1 focus:ring-red-500 rounded px-1"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-4 text-xs text-[var(--oqh-text-muted)]">
                <div>
                  <span className="font-medium">Registration ID:</span> {provider.registrationId}
                </div>
                {provider.protocol === 'OIDC' && (
                  <>
                    <div><span className="font-medium">Issuer:</span> {provider.issuerUri || '\u2014'}</div>
                    <div><span className="font-medium">Client ID:</span> {provider.clientId || '\u2014'}</div>
                  </>
                )}
                {provider.protocol === 'SAML' && (
                  <>
                    <div><span className="font-medium">Entity ID:</span> {provider.entityId || '\u2014'}</div>
                    <div><span className="font-medium">SSO URL:</span> {provider.ssoUrl || '\u2014'}</div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {(showCreate || editId) && (
        <SsoProviderModal
          providerId={editId}
          onClose={() => { setShowCreate(false); setEditId(null); }}
        />
      )}
    </div>
  );
}

function SsoProviderModal({ providerId, onClose }: { providerId: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const isEdit = !!providerId;

  const { data: existing } = useQuery({
    queryKey: ['sso-provider', providerId],
    queryFn: () => ssoApi.getProvider(providerId!),
    enabled: isEdit,
  });

  const [form, setForm] = useState<CreateSsoProviderRequest>({
    name: '',
    protocol: 'OIDC',
    providerType: 'GENERIC',
    registrationId: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEdit && existing) {
      setForm({
        name: existing.name,
        protocol: existing.protocol,
        providerType: existing.providerType,
        registrationId: existing.registrationId,
        clientId: existing.clientId,
        issuerUri: existing.issuerUri,
        authorizationUri: existing.authorizationUri,
        tokenUri: existing.tokenUri,
        jwkSetUri: existing.jwkSetUri,
        userInfoUri: existing.userInfoUri,
        scopes: existing.scopes,
        entityId: existing.entityId,
        ssoUrl: existing.ssoUrl,
        metadataUrl: existing.metadataUrl,
        signRequests: existing.signRequests,
        wantAssertionsSigned: existing.wantAssertionsSigned,
        attributeMapping: existing.attributeMapping,
        defaultRoleName: existing.defaultRoleName,
        autoProvision: existing.autoProvision,
      });
    }
  }, [isEdit, existing]);

  const createMutation = useMutation({
    mutationFn: (data: CreateSsoProviderRequest) => ssoApi.createProvider(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sso-providers'] });
      onClose();
    },
    onError: (err: Error & { response?: { data?: { message?: string }; status?: number } }) => {
      const status = err.response?.status;
      if (status === 400) {
        setError(err.response?.data?.message || 'Invalid SSO provider configuration.');
      } else if (status === 409) {
        setError('An SSO provider with this registration ID already exists.');
      } else {
        setError('Failed to create provider. Please try again.');
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: CreateSsoProviderRequest) => ssoApi.updateProvider(providerId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sso-providers'] });
      onClose();
    },
    onError: (err: Error & { response?: { data?: { message?: string }; status?: number } }) => {
      const status = err.response?.status;
      if (status === 400) {
        setError(err.response?.data?.message || 'Invalid SSO provider configuration.');
      } else {
        setError('Failed to update provider. Please try again.');
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Client-side URL validation
    const urlFields = ['issuerUri', 'authorizationUri', 'tokenUri', 'jwkSetUri', 'userInfoUri', 'ssoUrl', 'metadataUrl'] as const;
    for (const field of urlFields) {
      const value = form[field];
      if (value && !isValidUrl(value)) {
        setError(`Invalid URL for ${field}. Must be a valid HTTP(S) URL.`);
        return;
      }
    }

    if (isEdit) {
      updateMutation.mutate(form);
    } else {
      createMutation.mutate(form);
    }
  };

  const set = (key: keyof CreateSsoProviderRequest, value: unknown) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-[var(--oqh-border)] flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--oqh-text)]">
            {isEdit ? 'Edit' : 'Add'} SSO Provider
          </h2>
          <button onClick={onClose} className="text-[var(--oqh-text-muted)] hover:text-[var(--oqh-text)]" aria-label="Close">
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200" role="alert">
              {String(error)}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input id="sso-name" label="Provider Name *" value={form.name} onChange={(e) => set('name', e.target.value)} required />
            <Input id="sso-reg-id" label="Registration ID *" value={form.registrationId} onChange={(e) => set('registrationId', e.target.value)} required disabled={isEdit} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Protocol *</label>
              <select
                value={form.protocol}
                onChange={(e) => set('protocol', e.target.value)}
                className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm"
                disabled={isEdit}
              >
                <option value="OIDC">OIDC (OpenID Connect)</option>
                <option value="SAML">SAML 2.0</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Provider Type</label>
              <select
                value={form.providerType}
                onChange={(e) => set('providerType', e.target.value)}
                className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm"
              >
                {PROVIDER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {form.protocol === 'OIDC' && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[var(--oqh-text)] border-b pb-2">OIDC Configuration</h3>
              <div className="grid grid-cols-2 gap-4">
                <Input id="sso-client-id" label="Client ID *" value={form.clientId || ''} onChange={(e) => set('clientId', e.target.value)} required />
                <Input id="sso-client-secret" label="Client Secret" type="password" autoComplete="off" value={form.clientSecret || ''} onChange={(e) => set('clientSecret', e.target.value)} placeholder={isEdit ? '(unchanged)' : ''} />
              </div>
              <Input id="sso-issuer" label="Issuer URI *" value={form.issuerUri || ''} onChange={(e) => set('issuerUri', e.target.value)} required placeholder="https://" />
              <Input id="sso-scopes" label="Scopes" value={form.scopes || 'openid,profile,email'} onChange={(e) => set('scopes', e.target.value)} />
              <Input id="sso-auth-uri" label="Authorization URI (optional)" value={form.authorizationUri || ''} onChange={(e) => set('authorizationUri', e.target.value)} placeholder="https://" />
              <Input id="sso-token-uri" label="Token URI (optional)" value={form.tokenUri || ''} onChange={(e) => set('tokenUri', e.target.value)} placeholder="https://" />
            </div>
          )}

          {form.protocol === 'SAML' && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[var(--oqh-text)] border-b pb-2">SAML 2.0 Configuration</h3>
              <Input id="sso-entity-id" label="IdP Entity ID *" value={form.entityId || ''} onChange={(e) => set('entityId', e.target.value)} required />
              <Input id="sso-sso-url" label="SSO URL *" value={form.ssoUrl || ''} onChange={(e) => set('ssoUrl', e.target.value)} required placeholder="https://" />
              <Input id="sso-metadata-url" label="Metadata URL (optional)" value={form.metadataUrl || ''} onChange={(e) => set('metadataUrl', e.target.value)} placeholder="https://" />
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">IdP Certificate (PEM) {!isEdit && '*'}</label>
                <textarea
                  value={form.certificate || ''}
                  onChange={(e) => set('certificate', e.target.value)}
                  rows={4}
                  className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-xs font-mono"
                  placeholder="-----BEGIN CERTIFICATE-----"
                  required={!isEdit}
                />
              </div>
              <div className="text-xs text-[var(--oqh-text-muted)] bg-gray-50 p-3 rounded-lg">
                <p className="font-medium mb-1">Service Provider Details</p>
                <p>ACS URL: <code>{window.location.origin}/login/saml2/sso/{form.registrationId || '{registrationId}'}</code></p>
                <p>Metadata: <code>{window.location.origin}/saml2/service-provider-metadata/{form.registrationId || '{registrationId}'}</code></p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[var(--oqh-text)] border-b pb-2">Provisioning</h3>
            <div className="grid grid-cols-2 gap-4">
              <Input id="sso-role" label="Default Role" value={form.defaultRoleName || 'QA_ENGINEER'} onChange={(e) => set('defaultRoleName', e.target.value)} />
              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="sso-auto-provision"
                  checked={form.autoProvision !== false}
                  onChange={(e) => set('autoProvision', e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="sso-auto-provision" className="text-sm text-[var(--oqh-text)]">Auto-provision new users</label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[var(--oqh-border)]">
            <Button type="button" onClick={onClose} className="bg-gray-100 text-[var(--oqh-text)] hover:bg-gray-200">
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Provider'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
