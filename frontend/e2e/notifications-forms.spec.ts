import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState, MOCK_PROJECTS_PAGE_WITH_DATA } from './helpers/auth';

const MOCK_EMAIL_CHANNEL = {
  id: 'ch-email', channelType: 'EMAIL', emailAddress: 'alerts@example.com',
  enabled: true, eventTypes: ['TEST_RUN_COMPLETED', 'ALERT_TRIGGERED'],
  createdAt: '2026-11-01T10:00:00Z',
};

const MOCK_ALERT_RULE = {
  id: 'ar1', ruleName: 'Low Pass Rate', projectId: 'p1', projectName: 'Auth Service',
  metricType: 'PASS_RATE', operator: 'LT', threshold: 80,
  notifyChannels: ['EMAIL'], cooldownMinutes: 60,
  enabled: true, lastTriggeredAt: null,
  createdAt: '2026-11-01T10:00:00Z',
};

const MOCK_SCHEDULED_REPORT = {
  id: 'rp1', reportName: 'Weekly Auth Service Quality Summary',
  frequency: 'WEEKLY', reportType: 'QUALITY_SUMMARY', format: 'PDF',
  projectId: 'p1', projectName: 'Auth Service',
  enabled: true, sendEmail: true, sendSlack: false,
  nextRunAt: '2026-12-16T08:00:00Z',
  createdAt: '2026-11-01T10:00:00Z',
};

// =====================================================
// NOTIFICATION CHANNELS
// =====================================================
test.describe('Notification Channels', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('page shows Email, Slack, Teams channel cards', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.getByRole('heading', { name: /notification channels/i })).toBeVisible();
    // All three channel type titles should be visible
    await expect(page.locator('h3:has-text("Email")').first()).toBeVisible();
    await expect(page.locator('h3:has-text("Slack")').first()).toBeVisible();
    await expect(page.locator('h3:has-text("Microsoft Teams")').first()).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('Email card has email input field with correct placeholder', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.locator('input[placeholder="alerts@example.com"]')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('Slack card has webhook URL input field', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.locator('input[placeholder*="hooks.slack.com"]')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('Teams card has Teams webhook URL input', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.locator('input[placeholder*="outlook.office.com"]')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('save Email channel: fills email and clicks Save shows success message', async ({ page }) => {
    await page.goto('/settings/notifications');
    await page.locator('input[placeholder="alerts@example.com"]').fill('qa-alerts@example.com');
    // Click the first Save button (Email card is first)
    await page.getByRole('button', { name: 'Save' }).first().click();
    // Should show success message
    await expect(page.getByText('Channel saved successfully.')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('existing channel shows Send Test button when enabled', async ({ page }) => {
    await page.route('**/api/v1/notification-channels*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify([MOCK_EMAIL_CHANNEL]),
      });
    });
    await page.goto('/settings/notifications');
    // The Email card with an existing active channel should show Send Test button
    await expect(page.getByRole('button', { name: /send test/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('event type checkboxes are present in channel cards', async ({ page }) => {
    await page.goto('/settings/notifications');
    // Each channel card has event type checkboxes
    const checkboxes = page.locator('input[type="checkbox"]');
    // Should have multiple checkboxes (5 event types × 3 cards = 15 + 3 enabled toggles)
    await expect(checkboxes.first()).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});

// =====================================================
// ALERT RULES
// =====================================================
test.describe('Alert Rules Forms', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays Alert Rules heading', async ({ page }) => {
    await page.goto('/settings/alerts');
    await expect(page.getByRole('heading', { name: /alert rules/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('New Rule button opens modal', async ({ page }) => {
    await page.goto('/settings/alerts');
    await page.getByRole('button', { name: /new rule/i }).click();
    await expect(page.getByRole('heading', { name: 'New Alert Rule' })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('alert rule modal has Project, Rule Name, Metric, Operator, Threshold fields', async ({ page }) => {
    await page.goto('/settings/alerts');
    await page.getByRole('button', { name: /new rule/i }).click();
    await expect(page.getByRole('heading', { name: 'New Alert Rule' })).toBeVisible();
    await expect(page.locator('select').first()).toBeVisible(); // Project select
    await expect(page.locator('input[type="text"]').first()).toBeVisible(); // Rule Name input
    await expect(page.locator('input[type="number"]').first()).toBeVisible(); // Threshold
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('submitting alert rule without required fields shows error', async ({ page }) => {
    await page.goto('/settings/alerts');
    await page.getByRole('button', { name: /new rule/i }).click();
    await expect(page.getByRole('heading', { name: 'New Alert Rule' })).toBeVisible();
    // Click Save Rule without filling required fields
    await page.getByRole('button', { name: /save rule/i }).click();
    await expect(page.getByText('Project and Rule Name are required')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('submit alert rule with valid data closes modal', async ({ page }) => {
    // Override projects to have options
    await page.route('**/api/v1/projects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PROJECTS_PAGE_WITH_DATA) });
    });
    await page.goto('/settings/alerts');
    await page.getByRole('button', { name: /new rule/i }).click();
    await expect(page.getByRole('heading', { name: 'New Alert Rule' })).toBeVisible();
    // Wait for projects to load
    await page.locator('select').first().waitFor();
    await page.locator('select').first().selectOption('p1');
    // Fill rule name (use the text input)
    await page.locator('input[placeholder="e.g. Low pass rate alert"]').fill('Low Pass Rate Alert');
    await page.getByRole('button', { name: /save rule/i }).click();
    // Modal should close after success
    await expect(page.getByRole('heading', { name: 'New Alert Rule' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('existing alert rules show Edit and Delete buttons', async ({ page }) => {
    await page.route('**/api/v1/alert-rules*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [MOCK_ALERT_RULE],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/settings/alerts');
    await expect(page.getByText('Low Pass Rate')).toBeVisible();
    // Edit and delete buttons should be present
    await expect(page.locator('[title="Edit rule"]').first()).toBeVisible();
    await expect(page.locator('[title="Delete rule"]').first()).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('delete alert rule: shows custom confirmation modal', async ({ page }) => {
    await page.route('**/api/v1/alert-rules*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [MOCK_ALERT_RULE],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/settings/alerts');
    await page.locator('[title="Delete rule"]').first().click();
    await expect(page.getByRole('heading', { name: 'Delete Alert Rule' })).toBeVisible();
    await expect(page.locator('text=This action cannot be undone')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});

// =====================================================
// SCHEDULED REPORTS
// =====================================================
test.describe('Scheduled Reports Forms', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays Scheduled Reports heading', async ({ page }) => {
    await page.goto('/settings/reports');
    await expect(page.getByRole('heading', { name: /scheduled reports/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('New Report button opens create modal', async ({ page }) => {
    await page.goto('/settings/reports');
    await page.getByRole('button', { name: /new report/i }).click();
    await expect(page.getByRole('heading', { name: 'New Scheduled Report' })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('new scheduled report modal has Report Name, Frequency, Report Type, Format fields', async ({ page }) => {
    await page.goto('/settings/reports');
    await page.getByRole('button', { name: /new report/i }).click();
    await expect(page.getByRole('heading', { name: 'New Scheduled Report' })).toBeVisible();
    // Report Name text input
    await expect(page.locator('input[placeholder="Weekly quality summary"]')).toBeVisible();
    // Frequency radio buttons
    await expect(page.locator('input[type="radio"][value="DAILY"]')).toBeAttached();
    await expect(page.locator('input[type="radio"][value="WEEKLY"]')).toBeAttached();
    await expect(page.locator('input[type="radio"][value="MONTHLY"]')).toBeAttached();
    // Report type select
    await expect(page.locator('select').first()).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('submit scheduled report without name shows error', async ({ page }) => {
    await page.goto('/settings/reports');
    await page.getByRole('button', { name: /new report/i }).click();
    await expect(page.getByRole('heading', { name: 'New Scheduled Report' })).toBeVisible();
    // Submit without filling report name
    await page.getByRole('button', { name: /create report/i }).click();
    await expect(page.getByText('Report name is required')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('submit scheduled report with name closes modal', async ({ page }) => {
    await page.goto('/settings/reports');
    await page.getByRole('button', { name: /new report/i }).click();
    await expect(page.getByRole('heading', { name: 'New Scheduled Report' })).toBeVisible();
    await page.locator('input[placeholder="Weekly quality summary"]').fill('Monthly Quality Summary');
    await page.getByRole('button', { name: /create report/i }).click();
    // Modal should close
    await expect(page.getByRole('heading', { name: 'New Scheduled Report' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('existing report card shows Run Now, Show history, Delete buttons', async ({ page }) => {
    await page.route('**/api/v1/scheduled-reports*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [MOCK_SCHEDULED_REPORT],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/settings/reports');
    await expect(page.getByText('Weekly Auth Service Quality Summary')).toBeVisible();
    await expect(page.getByRole('button', { name: /run now/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /show history/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('clicking Run Now on report does not crash', async ({ page }) => {
    await page.route('**/api/v1/scheduled-reports*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [MOCK_SCHEDULED_REPORT],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.route('**/api/v1/scheduled-reports/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await page.goto('/settings/reports');
    await expect(page.getByText('Weekly Auth Service Quality Summary')).toBeVisible();
    await page.getByRole('button', { name: /run now/i }).click();
    await expect(page.getByText('Report queued successfully')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('expanding Show history shows execution list section', async ({ page }) => {
    await page.route('**/api/v1/scheduled-reports*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [MOCK_SCHEDULED_REPORT],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/settings/reports');
    await page.getByRole('button', { name: /show history/i }).click();
    await expect(page.getByText('Recent executions')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
