import api from './client';

export interface SsoLoginOption {
  registrationId: string;
  name: string;
  protocol: 'OIDC' | 'SAML';
  providerType: string;
  loginUrl: string;
}

export interface SsoProvider {
  id: string;
  name: string;
  protocol: 'OIDC' | 'SAML';
  providerType: string;
  registrationId: string;
  enabled: boolean;
  clientId?: string;
  hasClientSecret: boolean;
  issuerUri?: string;
  authorizationUri?: string;
  tokenUri?: string;
  jwkSetUri?: string;
  userInfoUri?: string;
  scopes?: string;
  entityId?: string;
  ssoUrl?: string;
  hasCertificate: boolean;
  metadataUrl?: string;
  signRequests: boolean;
  wantAssertionsSigned: boolean;
  hasSpPrivateKey: boolean;
  hasSpCertificate: boolean;
  attributeMapping: Record<string, string>;
  defaultRoleName: string;
  autoProvision: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSsoProviderRequest {
  name: string;
  protocol: 'OIDC' | 'SAML';
  providerType: string;
  registrationId: string;
  clientId?: string;
  clientSecret?: string;
  issuerUri?: string;
  authorizationUri?: string;
  tokenUri?: string;
  jwkSetUri?: string;
  userInfoUri?: string;
  scopes?: string;
  entityId?: string;
  ssoUrl?: string;
  certificate?: string;
  metadataUrl?: string;
  signRequests?: boolean;
  wantAssertionsSigned?: boolean;
  spPrivateKey?: string;
  spCertificate?: string;
  attributeMapping?: Record<string, string>;
  defaultRoleName?: string;
  autoProvision?: boolean;
}

export interface UpdateSsoProviderRequest {
  name?: string;
  providerType?: string;
  clientId?: string;
  clientSecret?: string;
  issuerUri?: string;
  authorizationUri?: string;
  tokenUri?: string;
  jwkSetUri?: string;
  userInfoUri?: string;
  scopes?: string;
  entityId?: string;
  ssoUrl?: string;
  certificate?: string;
  metadataUrl?: string;
  signRequests?: boolean;
  wantAssertionsSigned?: boolean;
  spPrivateKey?: string;
  spCertificate?: string;
  attributeMapping?: Record<string, string>;
  defaultRoleName?: string;
  autoProvision?: boolean;
}

export const ssoApi = {
  getLoginOptions: () =>
    api.get<SsoLoginOption[]>('/auth/sso/providers').then((r) => r.data),

  getProviders: () =>
    api.get<SsoProvider[]>('/sso/providers').then((r) => r.data),

  getProvider: (id: string) =>
    api.get<SsoProvider>(`/sso/providers/${id}`).then((r) => r.data),

  createProvider: (data: CreateSsoProviderRequest) =>
    api.post<SsoProvider>('/sso/providers', data).then((r) => r.data),

  updateProvider: (id: string, data: UpdateSsoProviderRequest) =>
    api.put<SsoProvider>(`/sso/providers/${id}`, data).then((r) => r.data),

  deleteProvider: (id: string) =>
    api.delete(`/sso/providers/${id}`),

  toggleProvider: (id: string, enabled: boolean) =>
    api.patch<SsoProvider>(`/sso/providers/${id}/toggle?enabled=${enabled}`).then((r) => r.data),
};
