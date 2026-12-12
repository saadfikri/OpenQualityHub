import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

test.describe('Maestro', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays maestro dashboard page', async ({ page }) => {
    await page.goto('/maestro');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('maestro page renders without error', async ({ page }) => {
    await page.goto('/maestro');
    const pageContent = page.locator('main, [role="main"]');
    await expect(pageContent).toBeVisible();
  });

  test('renders with maestro data', async ({ page }) => {
    await page.unroute('**/api/v1/maestro/**');
    await page.route('**/api/v1/maestro/**', async (route) => {
      const url = route.request().url();
      if (url.includes('/dashboard')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            totalFlows: 24,
            passedFlows: 20,
            failedFlows: 4,
            passRate: 83.3,
            platformBreakdown: [
              { platform: 'iOS', total: 12, passed: 10, failed: 2 },
              { platform: 'Android', total: 12, passed: 10, failed: 2 },
            ],
            recentRuns: [],
          }),
        });
      } else if (url.includes('/device-matrix')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ devices: [] }),
        });
      } else if (url.includes('/flow-analytics')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ flows: [] }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
        });
      }
    });
    await page.goto('/maestro');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('displays maestro flows page', async ({ page }) => {
    await page.goto('/maestro/flows');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('maestro flows renders with data', async ({ page }) => {
    await page.unroute('**/api/v1/maestro/**');
    await page.route('**/api/v1/maestro/**', async (route) => {
      const url = route.request().url();
      if (url.includes('/flows')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            content: [
              {
                id: 'mf1', flowName: 'Login Flow', platform: 'iOS',
                deviceName: 'iPhone 14', osVersion: '16.0',
                status: 'PASSED', duration: 4200,
                testRunId: 'tr1', testRunName: 'Mobile regression v3.1',
                executedAt: '2026-11-20T14:00:00Z',
              },
            ],
            totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
          }),
        });
      } else if (url.includes('/dashboard')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ totalFlows: 1, passedFlows: 1, failedFlows: 0, passRate: 100.0, platformBreakdown: [], recentRuns: [] }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
        });
      }
    });
    await page.goto('/maestro/flows');
    await expect(page.getByText('Login Flow')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
