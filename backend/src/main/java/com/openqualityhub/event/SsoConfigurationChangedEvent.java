package com.openqualityhub.event;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;

@Getter
public class SsoConfigurationChangedEvent extends ApplicationEvent {

    private final String registrationId;

    public SsoConfigurationChangedEvent(Object source, String registrationId) {
        super(source);
        this.registrationId = registrationId;
    }
}
