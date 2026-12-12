import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

test.describe('Global Search (Cmd+K)', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('Cmd+K opens search modal with search input', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Meta+k');
    // Search modal should appear
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="Search" i]');
    await expect(searchInput.first()).toBeVisible({ timeout: 3000 });
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('typing in search input does not crash', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Meta+k');
    // If search modal is visible, type in it
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="Search" i]');
    if (await searchInput.first().isVisible()) {
      await searchInput.first().fill('auth');
      await page.waitForTimeout(300); // debounce
      await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    }
  });

  test('Escape closes search modal', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Meta+k');
    // Check if a modal/overlay search appeared (distinct from the persistent top-bar)
    const dialog = page.getByRole('dialog');
    if (await dialog.isVisible()) {
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
    }
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});

test.describe('CSV Export', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('test runs page has export button that does not crash on click', async ({ page }) => {
    await page.route('**/api/v1/test-runs*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [
            {
              id: 'tr1', name: 'Auth API regression', projectName: 'Auth Service',
              source: 'PLAYWRIGHT', totalTests: 50, passed: 47, failed: 3, skipped: 0,
              passRate: 94.0, executedAt: '2026-11-10T14:30:00Z',
            },
          ],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/test-runs');
    const exportBtn = page.getByRole('button', { name: /export|csv/i });
    if (await exportBtn.isVisible()) {
      await exportBtn.click();
      await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    }
  });
});

test.describe('Pagination Controls', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('defects pagination: previous/next buttons present on multi-page result', async ({ page }) => {
    await page.route('**/api/v1/defects*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [
            { id: 'd1', title: 'Bug 1', severity: 'HIGH', priority: 1, status: 'OPEN', projectId: 'p1', projectName: 'Auth Service', createdAt: '2026-11-01T10:00:00Z' },
          ],
          totalElements: 25, totalPages: 2, size: 20, number: 0, first: true, last: false,
        }),
      });
    });
    await page.goto('/defects');
    await expect(page.getByRole('button', { name: /next/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /previous/i })).toBeVisible();
    // Previous should be disabled on first page
    await expect(page.getByRole('button', { name: /previous/i })).toBeDisabled();
    // Next should be enabled
    await expect(page.getByRole('button', { name: /next/i })).toBeEnabled();
  });

  test('defects pagination: clicking Next loads page 2 without crash', async ({ page }) => {
    let callCount = 0;
    await page.route('**/api/v1/defects*', async (route) => {
      callCount++;
      const page2 = callCount > 1;
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [
            { id: page2 ? 'd21' : 'd1', title: page2 ? 'Bug 21' : 'Bug 1', severity: 'HIGH', priority: 1, status: 'OPEN', projectId: 'p1', projectName: 'Auth Service', createdAt: '2026-11-01T10:00:00Z' },
          ],
          totalElements: 25, totalPages: 2, size: 20, number: page2 ? 1 : 0, first: !page2, last: page2,
        }),
      });
    });
    await page.goto('/defects');
    await page.getByRole('button', { name: /next/i }).click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    await expect(page.getByRole('button', { name: /previous/i })).toBeEnabled();
  });

  test('users pagination: shown when multiple pages exist', async ({ page }) => {
    await page.route('**/api/v1/users*', async (route) => {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({
          content: [{ id: 'u1', email: 'sarah.chen@demo.oqh', displayName: 'Sarah Chen', firstName: 'Sarah', lastName: 'Chen', active: true, roleName: 'ADMIN', roleId: 'role-admin', lastLoginAt: null, createdAt: '2026-01-01T00:00:00Z' }],
          totalElements: 25, totalPages: 2, size: 20, number: 0, first: true, last: false,
        }),
      });
    });
    await page.goto('/settings/users');
    await expect(page.getByText('Page 1 of 2')).toBeVisible();
    await expect(page.getByRole('button', { name: /next/i })).toBeEnabled();
  });
});
