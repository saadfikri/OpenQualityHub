package com.openqualityhub.service;

import java.util.UUID;

public interface AlertEvaluationService {

    void evaluateProjectAlerts(UUID projectId);

    void evaluateAllProjects();
}
