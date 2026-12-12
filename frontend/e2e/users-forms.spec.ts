import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

const MOCK_USERS_PAGE = {
  content: [
    {
      id: 'u1', email: 'sarah.chen@demo.oqh', displayName: 'Sarah Chen',
      firstName: 'Sarah', lastName: 'Chen',
      active: true, roleName: 'ADMIN', roleId: 'role-admin',
      lastLoginAt: '2026-11-20T10:00:00Z', createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'u2', email: 'john.dev@demo.oqh', displayName: 'John Dev',
      firstName: 'John', lastName: 'Dev',
      active: true, roleName: 'TESTER', roleId: 'role-tester',
      lastLoginAt: '2026-11-18T10:00:00Z', createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'u3', email: 'alice.qa@demo.oqh', displayName: 'Alice QA',
      firstName: 'Alice', lastName: 'QA',
      active: false, roleName: 'VIEWER', roleId: 'role-viewer',
      lastLoginAt: null, createdAt: '2026-01-01T00:00:00Z',
    },
  ],
  totalElements: 3, totalPages: 1, size: 20, number: 0, first: true, last: true,
};

test.describe('User Management', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
    // Override users mock with richer data
    await page.route('**/api/v1/users*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_USERS_PAGE) });
    });
  });

  test('User Management page loads with heading', async ({ page }) => {
    await page.goto('/settings/users');
    await expect(page.getByRole('heading', { name: /user management/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('table shows users with email and role columns', async ({ page }) => {
    await page.goto('/settings/users');
    await expect(page.locator('tbody').getByText('sarah.chen@demo.oqh')).toBeVisible();
    await expect(page.locator('tbody').getByText('john.dev@demo.oqh')).toBeVisible();
    await expect(page.locator('text=3 users total')).toBeVisible();
  });

  test('role dropdown is present for each user row', async ({ page }) => {
    await page.goto('/settings/users');
    // Each user row has a role select dropdown
    const roleSelects = page.locator('tbody select');
    await expect(roleSelects.first()).toBeVisible();
  });

  test('role dropdown has available roles', async ({ page }) => {
    await page.goto('/settings/users');
    // Roles should be loaded from the /users/roles endpoint
    const firstSelect = page.locator('tbody select').first();
    await expect(firstSelect).toBeEnabled();
    // Check that ADMIN option is available
    await expect(firstSelect.locator('option[value="ADMIN"]')).toBeAttached();
  });

  test('deactivate button appears for active user', async ({ page }) => {
    await page.goto('/settings/users');
    await expect(page.locator('[title="Deactivate user"]').first()).toBeVisible();
  });

  test('activate button appears for inactive user', async ({ page }) => {
    await page.goto('/settings/users');
    await expect(page.locator('[title="Activate user"]').first()).toBeVisible();
  });

  test('clicking deactivate does not crash page', async ({ page }) => {
    await page.goto('/settings/users');
    await page.locator('[title="Deactivate user"]').first().click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('changing role in dropdown does not crash page', async ({ page }) => {
    await page.goto('/settings/users');
    // Change the first user role to MANAGER
    await page.locator('tbody select').first().selectOption('MANAGER');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('Active and Inactive status badges are visible', async ({ page }) => {
    await page.goto('/settings/users');
    await expect(page.locator('tbody').getByText('Active').first()).toBeVisible();
    await expect(page.locator('tbody').getByText('Inactive').first()).toBeVisible();
  });
});
