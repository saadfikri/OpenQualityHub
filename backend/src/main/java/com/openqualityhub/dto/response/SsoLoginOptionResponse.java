package com.openqualityhub.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SsoLoginOptionResponse {
    private String registrationId;
    private String name;
    private String protocol;
    private String providerType;
    private String loginUrl;
}
