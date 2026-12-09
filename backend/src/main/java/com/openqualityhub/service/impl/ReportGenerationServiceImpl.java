package com.openqualityhub.service.impl;

import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.TestIdentity;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.DefectRepository;
import com.openqualityhub.repository.ProjectRepository;
import com.openqualityhub.repository.TestIdentityRepository;
import com.openqualityhub.repository.TestRunRepository;
import com.openqualityhub.service.ReportGenerationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.jfree.chart.ChartFactory;
import org.jfree.chart.JFreeChart;
import org.jfree.chart.plot.CategoryPlot;
import org.jfree.chart.plot.PlotOrientation;
import org.jfree.data.category.DefaultCategoryDataset;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportGenerationServiceImpl implements ReportGenerationService {

    private final TestRunRepository testRunRepository;
    private final TestIdentityRepository testIdentityRepository;
    private final ProjectRepository projectRepository;
    private final DefectRepository defectRepository;

    private static final float MARGIN = 50f;
    private static final float PAGE_WIDTH = PDRectangle.A4.getWidth();
    private static final float PAGE_HEIGHT = PDRectangle.A4.getHeight();

    @Override
    public byte[] generateQualitySummaryPdf(UUID projectId, int days) {
        try (PDDocument doc = new PDDocument()) {
            Project project = projectRepository.findByIdAndDeletedFalse(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));

            Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
            List<Object[]> passRateTrend = testRunRepository.findDailyPassRateTrendByProject(since, projectId);
            long flakyCount = testIdentityRepository.countByProjectIdAndFlakyTrue(projectId);
            long totalTests = testIdentityRepository.countByProjectId(projectId);

            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                // Header bar — blue
                cs.setNonStrokingColor(0.231f, 0.509f, 0.965f);
                cs.addRect(0, PAGE_HEIGHT - 70, PAGE_WIDTH, 70);
                cs.fill();

                // Title
                cs.setNonStrokingColor(1f, 1f, 1f);
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 20);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 44);
                cs.showText("Quality Summary Report");
                cs.endText();

                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 62);
                cs.showText(project.getName() + " \u2014 Last " + days + " days \u2014 " + LocalDate.now());
                cs.endText();

                cs.setNonStrokingColor(0.1f, 0.1f, 0.1f);
                float yPos = PAGE_HEIGHT - 110;

                drawLabel(cs, "Total Tests", String.valueOf(totalTests), MARGIN, yPos);
                drawLabel(cs, "Flaky Tests", String.valueOf(flakyCount), MARGIN + 150, yPos);

                if (!passRateTrend.isEmpty()) {
                    Object lastRate = passRateTrend.get(passRateTrend.size() - 1)[1];
                    String passRateStr = lastRate != null
                            ? String.format("%.1f%%", ((Number) lastRate).doubleValue()) : "N/A";
                    drawLabel(cs, "Latest Pass Rate", passRateStr, MARGIN + 300, yPos);
                }

                yPos -= 60;

                // Pass rate trend chart
                if (!passRateTrend.isEmpty()) {
                    DefaultCategoryDataset dataset = new DefaultCategoryDataset();
                    for (Object[] row : passRateTrend) {
                        if (row[0] != null && row[1] != null) {
                            dataset.addValue(((Number) row[1]).doubleValue(), "Pass Rate", row[0].toString());
                        }
                    }

                    JFreeChart chart = ChartFactory.createLineChart(
                            "Pass Rate Trend", "Date", "Pass Rate (%)",
                            dataset, PlotOrientation.VERTICAL, false, false, false);

                    chart.setBackgroundPaint(Color.WHITE);
                    CategoryPlot plot = chart.getCategoryPlot();
                    plot.setBackgroundPaint(Color.WHITE);
                    plot.setRangeGridlinePaint(Color.LIGHT_GRAY);

                    BufferedImage chartImage = chart.createBufferedImage(500, 250);
                    PDImageXObject pdImage = LosslessFactory.createFromImage(doc, chartImage);
                    cs.drawImage(pdImage, MARGIN, yPos - 250, 500, 250);
                    yPos -= 270;
                }

                yPos -= 20;
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 12);
                cs.newLineAtOffset(MARGIN, yPos);
                cs.showText("Daily Trend");
                cs.endText();
                yPos -= 20;

                for (Object[] row : passRateTrend) {
                    if (yPos < 80) break;
                    cs.beginText();
                    cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                    cs.newLineAtOffset(MARGIN, yPos);
                    cs.showText(row[0] + "   Pass Rate: " +
                            (row[1] != null ? String.format("%.1f%%", ((Number) row[1]).doubleValue()) : "N/A"));
                    cs.endText();
                    yPos -= 15;
                }
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();

        } catch (Exception e) {
            log.error("Failed to generate quality summary PDF: {}", e.getMessage(), e);
            throw new RuntimeException("PDF generation failed", e);
        }
    }

    @Override
    public byte[] generateTestTrendsPdf(UUID projectId, int days) {
        try (PDDocument doc = new PDDocument()) {
            Project project = projectRepository.findByIdAndDeletedFalse(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));

            Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
            List<Object[]> volumeTrend = testRunRepository.findDailyTestVolumeByProject(since, projectId);

            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.setNonStrokingColor(0.231f, 0.509f, 0.965f);
                cs.addRect(0, PAGE_HEIGHT - 70, PAGE_WIDTH, 70);
                cs.fill();

                cs.setNonStrokingColor(1f, 1f, 1f);
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 20);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 44);
                cs.showText("Test Trends Report");
                cs.endText();

                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 62);
                cs.showText(project.getName() + " \u2014 Last " + days + " days \u2014 " + LocalDate.now());
                cs.endText();

                float yPos = PAGE_HEIGHT - 110;
                cs.setNonStrokingColor(0.1f, 0.1f, 0.1f);

                long totalRuns = testRunRepository.countByProjectIdAndDeletedFalse(projectId);
                drawLabel(cs, "Total Runs", String.valueOf(totalRuns), MARGIN, yPos);
                drawLabel(cs, "Days in Report", String.valueOf(days), MARGIN + 200, yPos);

                yPos -= 60;

                if (!volumeTrend.isEmpty()) {
                    DefaultCategoryDataset dataset = new DefaultCategoryDataset();
                    for (Object[] row : volumeTrend) {
                        if (row[0] != null && row[2] != null) {
                            dataset.addValue(((Number) row[2]).longValue(), "Tests", row[0].toString());
                        }
                    }

                    JFreeChart chart = ChartFactory.createBarChart(
                            "Daily Test Volume", "Date", "Tests",
                            dataset, PlotOrientation.VERTICAL, false, false, false);

                    chart.setBackgroundPaint(Color.WHITE);
                    CategoryPlot plot = chart.getCategoryPlot();
                    plot.setBackgroundPaint(Color.WHITE);

                    BufferedImage chartImage = chart.createBufferedImage(500, 250);
                    PDImageXObject pdImage = LosslessFactory.createFromImage(doc, chartImage);
                    cs.drawImage(pdImage, MARGIN, yPos - 250, 500, 250);
                    yPos -= 270;
                }

                yPos -= 20;
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 12);
                cs.newLineAtOffset(MARGIN, yPos);
                cs.showText("Daily Volume");
                cs.endText();
                yPos -= 20;

                for (Object[] row : volumeTrend) {
                    if (yPos < 80) break;
                    cs.beginText();
                    cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                    cs.newLineAtOffset(MARGIN, yPos);
                    cs.showText(row[0] + "   Runs: " + row[1] + "   Tests: " + row[2]);
                    cs.endText();
                    yPos -= 15;
                }
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();

        } catch (Exception e) {
            log.error("Failed to generate test trends PDF: {}", e.getMessage(), e);
            throw new RuntimeException("PDF generation failed", e);
        }
    }

    @Override
    public byte[] generateFlakyReportPdf(UUID projectId, int days) {
        try (PDDocument doc = new PDDocument()) {
            Project project = projectRepository.findByIdAndDeletedFalse(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));

            Page<TestIdentity> flakyTests = testIdentityRepository
                    .findByProjectIdAndFlakyTrueOrderByFlakyScoreDesc(projectId, Pageable.ofSize(50));

            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.setNonStrokingColor(0.231f, 0.509f, 0.965f);
                cs.addRect(0, PAGE_HEIGHT - 70, PAGE_WIDTH, 70);
                cs.fill();

                cs.setNonStrokingColor(1f, 1f, 1f);
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 20);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 44);
                cs.showText("Flaky Tests Report");
                cs.endText();

                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 62);
                cs.showText(project.getName() + " \u2014 Last " + days + " days \u2014 " + LocalDate.now());
                cs.endText();

                float yPos = PAGE_HEIGHT - 100;
                cs.setNonStrokingColor(0.1f, 0.1f, 0.1f);

                // Header row
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
                cs.newLineAtOffset(MARGIN, yPos);
                cs.showText("Test Name");
                cs.endText();
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
                cs.newLineAtOffset(MARGIN + 300, yPos);
                cs.showText("Flaky Score");
                cs.endText();
                yPos -= 15;

                for (TestIdentity ti : flakyTests.getContent()) {
                    if (yPos < 60) break;
                    String name = ti.getTestName();
                    if (name != null && name.length() > 55) name = name.substring(0, 52) + "...";
                    cs.beginText();
                    cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
                    cs.newLineAtOffset(MARGIN, yPos);
                    cs.showText(name != null ? name : "(unnamed)");
                    cs.endText();
                    cs.beginText();
                    cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
                    cs.newLineAtOffset(MARGIN + 300, yPos);
                    cs.showText(ti.getFlakyScore() != null ? String.format("%.2f", ti.getFlakyScore()) : "-");
                    cs.endText();
                    yPos -= 14;
                }
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();

        } catch (Exception e) {
            log.error("Failed to generate flaky report PDF: {}", e.getMessage(), e);
            throw new RuntimeException("PDF generation failed", e);
        }
    }

    @Override
    public byte[] generateDefectAnalysisPdf(UUID projectId, int days) {
        try (PDDocument doc = new PDDocument()) {
            Project project = projectRepository.findByIdAndDeletedFalse(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));

            long openDefects = defectRepository.countOpenByProjectId(projectId);

            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.setNonStrokingColor(0.231f, 0.509f, 0.965f);
                cs.addRect(0, PAGE_HEIGHT - 70, PAGE_WIDTH, 70);
                cs.fill();

                cs.setNonStrokingColor(1f, 1f, 1f);
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 20);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 44);
                cs.showText("Defect Analysis Report");
                cs.endText();

                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.newLineAtOffset(MARGIN, PAGE_HEIGHT - 62);
                cs.showText(project.getName() + " \u2014 Last " + days + " days \u2014 " + LocalDate.now());
                cs.endText();

                float yPos = PAGE_HEIGHT - 110;
                cs.setNonStrokingColor(0.1f, 0.1f, 0.1f);

                drawLabel(cs, "Open Defects", String.valueOf(openDefects), MARGIN, yPos);
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();

        } catch (Exception e) {
            log.error("Failed to generate defect analysis PDF: {}", e.getMessage(), e);
            throw new RuntimeException("PDF generation failed", e);
        }
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private void drawLabel(PDPageContentStream cs, String label, String value, float x, float y) throws IOException {
        cs.beginText();
        cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
        cs.newLineAtOffset(x, y);
        cs.showText(label);
        cs.endText();
        cs.beginText();
        cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 16);
        cs.newLineAtOffset(x, y - 18);
        cs.showText(value);
        cs.endText();
    }
}
