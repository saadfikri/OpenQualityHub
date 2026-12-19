package com.openqualityhub.mapper;

import com.openqualityhub.dto.response.SsoProviderResponse;
import com.openqualityhub.entity.SsoProviderConfiguration;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface SsoProviderMapper {

    @Mapping(target = "protocol", expression = "java(config.getProtocol().name())")
    @Mapping(target = "providerType", expression = "java(config.getProviderType().name())")
    @Mapping(target = "hasClientSecret", expression = "java(config.getClientSecret() != null && !config.getClientSecret().isBlank())")
    @Mapping(target = "hasCertificate", expression = "java(config.getCertificate() != null && !config.getCertificate().isBlank())")
    @Mapping(target = "hasSpPrivateKey", expression = "java(config.getSpPrivateKey() != null && !config.getSpPrivateKey().isBlank())")
    @Mapping(target = "hasSpCertificate", expression = "java(config.getSpCertificate() != null && !config.getSpCertificate().isBlank())")
    SsoProviderResponse toResponse(SsoProviderConfiguration config);
}
