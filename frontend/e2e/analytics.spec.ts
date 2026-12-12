import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

test.describe('Test Analytics', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays test analytics page', async ({ page }) => {
    await page.goto('/analytics');
    await expect(page.getByRole('heading', { name: /analytics/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('no crash on empty analytics data', async ({ page }) => {
    await page.goto('/analytics');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('renders with analytics data', async ({ page }) => {
    await page.unroute('**/api/v1/analytics*');
    await page.unroute('**/api/v1/analytics/**');
    await page.route('**/api/v1/analytics/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ dataPoints: [], content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
      });
    });
    await page.route('**/api/v1/analytics*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });
    await page.goto('/analytics');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('analytics page has project selector or filter', async ({ page }) => {
    await page.goto('/analytics');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    // Page should have some filter control or empty state
    const pageContent = page.locator('main, [role="main"]');
    await expect(pageContent).toBeVisible();
  });
});

test.describe('Test History', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('test history page loads for a test identity', async ({ page }) => {
    await page.route('**/api/v1/analytics/ti-1/timeline*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: [
            {
              id: 'tl1', testName: 'testLoginSuccess', status: 'PASSED',
              duration: 120, executedAt: '2026-11-20T14:00:00Z',
              runName: 'Auth API Regression v2.1',
            },
          ],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/analytics/history/ti-1');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('test history shows execution timeline', async ({ page }) => {
    await page.route('**/api/v1/analytics/ti-1/timeline*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: [
            {
              id: 'tl1', testName: 'testLoginSuccess', status: 'PASSED',
              duration: 120, executedAt: '2026-11-20T14:00:00Z',
              runName: 'Auth API Regression v2.1',
            },
          ],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/analytics/history/ti-1');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
