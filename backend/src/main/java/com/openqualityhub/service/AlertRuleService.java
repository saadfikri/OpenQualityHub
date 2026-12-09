package com.openqualityhub.service;

import com.openqualityhub.dto.request.CreateAlertRuleRequest;
import com.openqualityhub.dto.request.UpdateAlertRuleRequest;
import com.openqualityhub.dto.response.AlertEventResponse;
import com.openqualityhub.dto.response.AlertRuleResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface AlertRuleService {

    Page<AlertRuleResponse> getRules(UUID userId, Pageable pageable);

    AlertRuleResponse createRule(UUID userId, CreateAlertRuleRequest request);

    AlertRuleResponse updateRule(UUID ruleId, UUID userId, UpdateAlertRuleRequest request);

    void deleteRule(UUID ruleId, UUID userId);

    Page<AlertEventResponse> getRuleEvents(UUID ruleId, UUID userId, Pageable pageable);
}
