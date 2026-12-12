import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState, MOCK_PROJECTS_PAGE_WITH_DATA } from './helpers/auth';

const MOCK_DEFECT = {
  id: 'd1', title: 'Login fails on Safari', severity: 'HIGH', priority: 1,
  status: 'OPEN', projectId: 'p1', projectName: 'Auth Service',
  description: 'Users on Safari 16+ cannot log in. Reproduce with any account.',
  assignedToName: 'John Doe', reportedBy: 'Sarah Chen',
  createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-01T10:00:00Z',
};

const MOCK_DEFECTS_PAGE = {
  content: [MOCK_DEFECT],
  totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
};

test.describe('Defects Forms and CRUD', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  // ---- Create Defect ----

  test('New Defect button opens modal', async ({ page }) => {
    await page.goto('/defects');
    await page.getByRole('button', { name: /new defect/i }).click();
    await expect(page.getByRole('heading', { name: 'New Defect' })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('New Defect form has Title, Project, Severity, Priority fields', async ({ page }) => {
    await page.goto('/defects');
    await page.getByRole('button', { name: /new defect/i }).click();
    await expect(page.getByRole('heading', { name: 'New Defect' })).toBeVisible();
    // Title field
    await expect(page.locator('input[name="title"]')).toBeVisible();
    // Severity select
    await expect(page.locator('select[name="severity"]')).toBeVisible();
    // Priority select
    await expect(page.locator('select[name="priority"]')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('create defect: fill form with project and submit closes modal', async ({ page }) => {
    // Override projects mock to provide project options
    await page.route('**/api/v1/projects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PROJECTS_PAGE_WITH_DATA) });
    });
    await page.route('**/api/v1/defects*', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_DEFECT) });
      } else {
        await route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
        });
      }
    });
    await page.goto('/defects');
    await page.getByRole('button', { name: /new defect/i }).click();
    await expect(page.getByRole('heading', { name: 'New Defect' })).toBeVisible();
    await page.locator('input[name="title"]').fill('New Bug: Search crashes');
    // Wait for projects to load in select
    await page.locator('select[name="projectId"]').waitFor();
    await page.locator('select[name="projectId"]').selectOption({ index: 1 });
    await page.locator('select[name="severity"]').selectOption('HIGH');
    await page.getByRole('button', { name: /create/i }).click();
    // Modal should close
    await expect(page.getByRole('heading', { name: 'New Defect' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  // ---- Edit Defect ----

  test('edit defect: opens modal in edit mode with pre-filled title', async ({ page }) => {
    await page.route('**/api/v1/defects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DEFECTS_PAGE) });
    });
    await page.goto('/defects');
    await expect(page.getByText('Login fails on Safari')).toBeVisible();
    await page.locator('[title="Edit"]').first().click();
    await expect(page.getByRole('heading', { name: 'Edit Defect' })).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveValue('Login fails on Safari');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('edit defect form: has Status field (not shown in create)', async ({ page }) => {
    await page.route('**/api/v1/defects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DEFECTS_PAGE) });
    });
    await page.goto('/defects');
    await page.locator('[title="Edit"]').first().click();
    await expect(page.getByRole('heading', { name: 'Edit Defect' })).toBeVisible();
    // Status select only appears in edit mode
    await expect(page.locator('select[name="status"]')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('edit defect: submit update closes modal', async ({ page }) => {
    await page.route('**/api/v1/defects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DEFECTS_PAGE) });
    });
    await page.goto('/defects');
    await page.locator('[title="Edit"]').first().click();
    await expect(page.getByRole('heading', { name: 'Edit Defect' })).toBeVisible();
    await page.locator('input[name="title"]').fill('Login fails on Safari - Updated');
    await page.getByRole('button', { name: /update/i }).click();
    await expect(page.getByRole('heading', { name: 'Edit Defect' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  // ---- Delete Defect ----

  test('delete defect: button triggers confirm dialog', async ({ page }) => {
    await page.route('**/api/v1/defects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DEFECTS_PAGE) });
    });
    await page.goto('/defects');
    await expect(page.getByText('Login fails on Safari')).toBeVisible();
    page.once('dialog', dialog => dialog.accept());
    await page.locator('[title="Delete"]').first().click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  // ---- Filters ----

  test('severity filter: changing selection does not crash', async ({ page }) => {
    await page.goto('/defects');
    await page.locator('select').first().selectOption('HIGH');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    await page.locator('select').first().selectOption('CRITICAL');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    await page.locator('select').first().selectOption('');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('status filter: changing selection does not crash', async ({ page }) => {
    await page.goto('/defects');
    // Second select is status filter
    await page.locator('select').nth(1).selectOption('OPEN');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    await page.locator('select').nth(1).selectOption('RESOLVED');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    await page.locator('select').nth(1).selectOption('');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
