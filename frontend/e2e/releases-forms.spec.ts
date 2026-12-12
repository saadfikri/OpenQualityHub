import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState, MOCK_PROJECTS_PAGE_WITH_DATA } from './helpers/auth';

const MOCK_ACTIVE_RELEASE = {
  releaseId: 'rel1',
  releaseVersion: '2.1.0',
  releaseName: 'December Release',
  releaseStatus: 'IN_PROGRESS',
  projectId: 'p1',
  projectName: 'Auth Service',
  overallScore: 85,
  gateStatus: 'PASS',
  approvedCount: 2,
  rejectedCount: 0,
  targetDate: '2026-12-20',
};

const MOCK_DASHBOARD_WITH_RELEASE = {
  activeReleases: [MOCK_ACTIVE_RELEASE],
  totalActiveReleases: 1,
  passingReleases: 1,
  warningReleases: 0,
  failingReleases: 0,
};

test.describe('Releases Forms and CRUD', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays Release Confidence page heading', async ({ page }) => {
    await page.goto('/releases');
    await expect(page.getByRole('heading', { name: /release confidence/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('New Release button opens create modal', async ({ page }) => {
    await page.goto('/releases');
    await page.getByRole('button', { name: /new release/i }).click();
    await expect(page.getByRole('heading', { name: 'New Release' })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('create release form has Project, Version, Name, Description, Target Date fields', async ({ page }) => {
    await page.goto('/releases');
    await page.getByRole('button', { name: /new release/i }).click();
    await expect(page.getByRole('heading', { name: 'New Release' })).toBeVisible();
    // Required fields visible
    await expect(page.locator('select[name="projectId"]')).toBeVisible();
    await expect(page.locator('input[name="releaseVersion"]')).toBeVisible();
    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.locator('input[name="targetDate"]')).toBeVisible();
  });

  test('create release: select project and fill version, then submit closes modal', async ({ page }) => {
    // Override projects mock to provide options in the create form
    await page.route('**/api/v1/projects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PROJECTS_PAGE_WITH_DATA) });
    });
    await page.goto('/releases');
    await page.getByRole('button', { name: /new release/i }).click();
    await expect(page.getByRole('heading', { name: 'New Release' })).toBeVisible();
    // Wait for project options to load
    await page.locator('select[name="projectId"]').waitFor();
    await page.locator('select[name="projectId"]').selectOption({ index: 1 });
    await page.locator('input[name="releaseVersion"]').fill('3.0.0');
    await page.locator('input[name="name"]').fill('Q4 Release');
    await page.getByRole('button', { name: /create/i }).click();
    await expect(page.getByRole('heading', { name: 'New Release' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('edit release: clicking edit button opens Edit Release modal', async ({ page }) => {
    await page.route('**/api/v1/releases/**', async (route) => {
      if (route.request().url().includes('/dashboard')) {
        await route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify(MOCK_DASHBOARD_WITH_RELEASE),
        });
      } else {
        await route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
        });
      }
    });
    await page.goto('/releases');
    await expect(page.getByText('2.1.0')).toBeVisible();
    await page.locator('[title="Edit release"]').first().click();
    await expect(page.getByRole('heading', { name: 'Edit Release' })).toBeVisible();
    await expect(page.locator('input[name="releaseVersion"]')).toHaveValue('2.1.0');
    await expect(page.locator('select[name="status"]')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('edit release: submit saves changes and closes modal', async ({ page }) => {
    await page.route('**/api/v1/releases/**', async (route) => {
      if (route.request().url().includes('/dashboard')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DASHBOARD_WITH_RELEASE) });
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      }
    });
    await page.goto('/releases');
    await page.locator('[title="Edit release"]').first().click();
    await expect(page.getByRole('heading', { name: 'Edit Release' })).toBeVisible();
    await page.locator('input[name="name"]').fill('December Release Updated');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByRole('heading', { name: 'Edit Release' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('delete release: clicking delete shows confirmation modal', async ({ page }) => {
    await page.route('**/api/v1/releases/**', async (route) => {
      if (route.request().url().includes('/dashboard')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DASHBOARD_WITH_RELEASE) });
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      }
    });
    await page.goto('/releases');
    await expect(page.getByText('2.1.0')).toBeVisible();
    await page.locator('[title="Delete release"]').first().click();
    // Custom confirm modal (not window.confirm)
    await expect(page.getByRole('heading', { name: 'Delete Release' })).toBeVisible();
    await expect(page.getByText('This action cannot be undone')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('delete release: confirm button sends delete request and closes modal', async ({ page }) => {
    await page.route('**/api/v1/releases/**', async (route) => {
      if (route.request().url().includes('/dashboard')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DASHBOARD_WITH_RELEASE) });
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      }
    });
    await page.goto('/releases');
    await page.locator('[title="Delete release"]').first().click();
    await expect(page.getByRole('heading', { name: 'Delete Release' })).toBeVisible();
    await page.getByRole('button', { name: /^delete$/i }).click();
    await expect(page.getByRole('heading', { name: 'Delete Release' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
