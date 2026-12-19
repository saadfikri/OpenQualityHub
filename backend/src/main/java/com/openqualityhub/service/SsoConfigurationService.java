package com.openqualityhub.service;

import com.openqualityhub.dto.request.CreateSsoProviderRequest;
import com.openqualityhub.dto.request.UpdateSsoProviderRequest;
import com.openqualityhub.dto.response.SsoLoginOptionResponse;
import com.openqualityhub.dto.response.SsoProviderResponse;

import java.util.List;
import java.util.UUID;

public interface SsoConfigurationService {

    SsoProviderResponse create(UUID organizationId, CreateSsoProviderRequest request);

    SsoProviderResponse update(UUID organizationId, UUID providerId, UpdateSsoProviderRequest request);

    void delete(UUID organizationId, UUID providerId);

    SsoProviderResponse getById(UUID organizationId, UUID providerId);

    List<SsoProviderResponse> getByOrganization(UUID organizationId);

    SsoProviderResponse toggleEnabled(UUID organizationId, UUID providerId, boolean enabled);

    List<SsoLoginOptionResponse> getAllEnabledLoginOptions();
}
