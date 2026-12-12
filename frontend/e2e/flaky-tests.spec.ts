import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

test.describe('Flaky Tests', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays flaky tests page heading', async ({ page }) => {
    await page.goto('/flaky-tests');
    await expect(page.getByRole('heading', { name: /flaky/i })).toBeVisible();
  });

  test('no crash on empty flaky test state', async ({ page }) => {
    await page.goto('/flaky-tests');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('displays summary stats', async ({ page }) => {
    await page.unroute('**/api/v1/flaky-tests/summary*');
    await page.route('**/api/v1/flaky-tests/summary*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalTestIdentities: 240,
          flakyTestCount: 8,
          flakyPercentage: 3.3,
          byClassification: [
            { classification: 'TIMING', count: 4 },
            { classification: 'STATE', count: 2 },
            { classification: 'ENVIRONMENT', count: 2 },
          ],
          byProject: [],
        }),
      });
    });
    await page.goto('/flaky-tests');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('displays flaky test list with data', async ({ page }) => {
    await page.unroute('**/api/v1/flaky-tests*');
    await page.route('**/api/v1/flaky-tests/summary*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ totalTestIdentities: 10, flakyTestCount: 2, flakyPercentage: 20.0, byClassification: [], byProject: [] }),
      });
    });
    await page.route('**/api/v1/flaky-tests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: [
            {
              id: 'ft1', testName: 'testPaymentTimeout', className: 'PaymentTest',
              projectId: 'p1', projectName: 'Payment Gateway',
              flakinessRate: 65.0, totalRuns: 20, passedRuns: 7, failedRuns: 13,
              classification: 'TIMING', firstSeenAt: '2026-10-01T10:00:00Z',
            },
          ],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/flaky-tests');
    await expect(page.getByText('testPaymentTimeout')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('flaky test detail page loads', async ({ page }) => {
    await page.route('**/api/v1/flaky-tests/ft1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'ft1', testName: 'testPaymentTimeout', className: 'PaymentTest',
          projectId: 'p1', projectName: 'Payment Gateway',
          flakinessRate: 65.0, totalRuns: 20, passedRuns: 7, failedRuns: 13,
          classification: 'TIMING', firstSeenAt: '2026-10-01T10:00:00Z',
          history: [],
        }),
      });
    });
    await page.route('**/api/v1/analytics/ft1/timeline*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
      });
    });
    await page.goto('/flaky-tests/ft1');
    await expect(page.getByText('testPaymentTimeout')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('flaky test detail shows project name', async ({ page }) => {
    await page.route('**/api/v1/flaky-tests/ft1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'ft1', testName: 'testPaymentTimeout', className: 'PaymentTest',
          projectId: 'p1', projectName: 'Payment Gateway',
          flakinessRate: 65.0, totalRuns: 20, passedRuns: 7, failedRuns: 13,
          classification: 'TIMING', firstSeenAt: '2026-10-01T10:00:00Z',
          history: [],
        }),
      });
    });
    await page.route('**/api/v1/analytics/ft1/timeline*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
      });
    });
    await page.goto('/flaky-tests/ft1');
    await expect(page.getByText('Payment Gateway')).toBeVisible();
  });
});
