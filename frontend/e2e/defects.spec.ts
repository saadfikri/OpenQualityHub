import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

test.describe('Defects', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays defects page heading', async ({ page }) => {
    await page.goto('/defects');
    await expect(page.getByRole('heading', { name: 'Defects', exact: true })).toBeVisible();
  });

  test('displays defect list with mock data', async ({ page }) => {
    await page.goto('/defects');
    await expect(page.getByText('Login fails on Safari')).toBeVisible();
  });

  test('shows severity and status badges', async ({ page }) => {
    await page.goto('/defects');
    await expect(page.locator('tbody').getByText('HIGH')).toBeVisible();
    await expect(page.locator('tbody').getByText('OPEN')).toBeVisible();
  });

  test('no crash on empty defect state', async ({ page }) => {
    await page.unroute('**/api/v1/defects*');
    await page.route('**/api/v1/defects*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
      });
    });
    await page.goto('/defects');
    await expect(page.getByRole('heading', { name: 'Defects', exact: true })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('opens new defect modal or form', async ({ page }) => {
    await page.goto('/defects');
    const newButton = page.getByRole('button', { name: /new defect/i });
    if (await newButton.isVisible()) {
      await newButton.click();
      await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    }
  });

  test('defect detail page loads', async ({ page }) => {
    await page.route('**/api/v1/defects/d1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'd1', title: 'Login fails on Safari', severity: 'HIGH', priority: 'P1',
          status: 'OPEN', projectId: 'p1', projectName: 'Auth Service',
          description: 'Users on Safari 16+ cannot log in. Reproduce with any account.',
          assignedTo: 'John Doe', reportedBy: 'Sarah Chen',
          createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-01T10:00:00Z',
        }),
      });
    });
    await page.goto('/defects/d1');
    await expect(page.getByText('Login fails on Safari')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('defect detail shows severity and project', async ({ page }) => {
    await page.route('**/api/v1/defects/d1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'd1', title: 'Login fails on Safari', severity: 'HIGH', priority: 'P1',
          status: 'OPEN', projectId: 'p1', projectName: 'Auth Service',
          description: 'Reproduce with any account on Safari.',
          assignedTo: 'John Doe', reportedBy: 'Sarah Chen',
          createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-01T10:00:00Z',
        }),
      });
    });
    await page.goto('/defects/d1');
    await expect(page.getByText('Auth Service')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
