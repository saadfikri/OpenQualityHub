package com.openqualityhub.repository;

import com.openqualityhub.entity.SsoProviderConfiguration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SsoProviderConfigurationRepository extends JpaRepository<SsoProviderConfiguration, UUID> {

    List<SsoProviderConfiguration> findByOrganizationIdAndDeletedFalse(UUID organizationId);

    Optional<SsoProviderConfiguration> findByIdAndOrganizationIdAndDeletedFalse(UUID id, UUID organizationId);

    Optional<SsoProviderConfiguration> findByRegistrationIdAndEnabledTrueAndDeletedFalse(String registrationId);

    List<SsoProviderConfiguration> findByEnabledTrueAndDeletedFalse();

    boolean existsByRegistrationIdAndDeletedFalse(String registrationId);
}
