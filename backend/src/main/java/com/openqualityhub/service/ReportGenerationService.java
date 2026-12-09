package com.openqualityhub.service;

import java.util.UUID;

public interface ReportGenerationService {

    byte[] generateQualitySummaryPdf(UUID projectId, int days);

    byte[] generateTestTrendsPdf(UUID projectId, int days);

    byte[] generateFlakyReportPdf(UUID projectId, int days);

    byte[] generateDefectAnalysisPdf(UUID projectId, int days);
}
