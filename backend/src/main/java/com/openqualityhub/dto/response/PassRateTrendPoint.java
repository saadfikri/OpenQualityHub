package com.openqualityhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PassRateTrendPoint {
    private String date;
    private BigDecimal avgPassRate;
    private long totalTests;
    private long passed;
    private long failed;
}
