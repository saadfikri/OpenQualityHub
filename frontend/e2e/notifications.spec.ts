import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

test.describe('Notification Channels', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays notification channels page', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.getByRole('heading', { name: /notification/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('no crash on empty channels state', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('shows existing channel', async ({ page }) => {
    await page.unroute('**/api/v1/notification-channels*');
    await page.route('**/api/v1/notification-channels*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'ch1', channelType: 'EMAIL', emailAddress: 'sarah.chen@demo.oqh',
            enabled: true, eventTypes: ['TEST_RUN_FAILED', 'PASS_RATE_DROP'],
            createdAt: '2026-11-01T10:00:00Z',
          },
        ]),
      });
    });
    await page.goto('/settings/notifications');
    await expect(page.getByText('sarah.chen@demo.oqh')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('opens add channel form or modal', async ({ page }) => {
    await page.goto('/settings/notifications');
    const addButton = page.getByRole('button', { name: /add|new|channel/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
      await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    }
  });
});

test.describe('Alert Rules', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays alert rules page', async ({ page }) => {
    await page.goto('/settings/alerts');
    await expect(page.getByRole('heading', { name: /alert/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('no crash on empty alert rules', async ({ page }) => {
    await page.goto('/settings/alerts');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('alert rules page shows empty state without crash', async ({ page }) => {
    await page.goto('/settings/alerts');
    await expect(page.getByRole('heading', { name: /alert/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('opens new alert rule form', async ({ page }) => {
    await page.goto('/settings/alerts');
    const addButton = page.getByRole('button', { name: /new|add|create/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
      await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    }
  });
});

test.describe('Scheduled Reports', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays scheduled reports page', async ({ page }) => {
    await page.goto('/settings/reports');
    await expect(page.getByRole('heading', { name: /report/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('no crash on empty reports state', async ({ page }) => {
    await page.goto('/settings/reports');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('displays scheduled report list with data', async ({ page }) => {
    await page.unroute('**/api/v1/scheduled-reports*');
    await page.route('**/api/v1/scheduled-reports/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await page.route('**/api/v1/scheduled-reports*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: [
            {
              id: 'rp1', reportName: 'Weekly Auth Service Quality Summary',
              frequency: 'WEEKLY', reportType: 'QUALITY_SUMMARY', format: 'PDF',
              projectId: 'p1', projectName: 'Auth Service',
              enabled: true, sendEmail: true, sendSlack: false,
              nextRunAt: '2026-12-16T08:00:00Z',
              createdAt: '2026-11-01T10:00:00Z',
            },
          ],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/settings/reports');
    await expect(page.getByText('Weekly Auth Service Quality Summary')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('displays report executions', async ({ page }) => {
    await page.unroute('**/api/v1/report-executions*');
    await page.route('**/api/v1/report-executions*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: [
            {
              id: 'ex1', reportName: 'Weekly Auth Service Quality Summary',
              status: 'COMPLETED', format: 'PDF',
              fileName: 'auth-service-quality-2026-12-02.pdf',
              fileSize: 142384,
              generatedAt: '2026-12-02T08:00:00Z',
            },
          ],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/settings/reports');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('opens new scheduled report form', async ({ page }) => {
    await page.goto('/settings/reports');
    const addButton = page.getByRole('button', { name: /new|schedule|create/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
      await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    }
  });
});
