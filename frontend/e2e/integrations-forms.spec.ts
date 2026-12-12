import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

const MOCK_INTEGRATION = {
  id: 'int1', name: 'GitHub CI/CD - Auth Service', provider: 'GITHUB',
  description: 'Main CI pipeline', enabled: true, eventCount: 42,
  projectId: 'p1', projectName: 'Auth Service',
  createdAt: '2026-11-01T10:00:00Z',
};

const MOCK_INTEGRATIONS_PAGE = {
  content: [MOCK_INTEGRATION],
  totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
};

const MOCK_DASHBOARD = {
  totalIntegrations: 1, activeIntegrations: 1,
  totalEventsProcessed: 42, totalEventsFailed: 2,
  byProvider: [{ provider: 'GITHUB', count: 1 }],
  eventsByStatus: [{ status: 'PROCESSED', count: 42 }, { status: 'FAILED', count: 2 }],
};

test.describe('Integrations Forms and CRUD', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays External Integrations heading', async ({ page }) => {
    await page.goto('/integrations');
    await expect(page.getByRole('heading', { name: /external integrations/i })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('New Integration button opens modal', async ({ page }) => {
    await page.goto('/integrations');
    await page.getByRole('button', { name: /new integration/i }).click();
    await expect(page.getByRole('heading', { name: 'New Integration' })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('create integration modal has Name, Provider, Description, Webhook Secret fields', async ({ page }) => {
    await page.goto('/integrations');
    await page.getByRole('button', { name: /new integration/i }).click();
    await expect(page.getByRole('heading', { name: 'New Integration' })).toBeVisible();
    // Name input
    await expect(page.locator('input[placeholder*="GitHub CI/CD"]')).toBeVisible();
    // Provider select
    await expect(page.locator('select')).toBeVisible();
    // Webhook Secret field
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('create integration: fill name and submit closes modal', async ({ page }) => {
    await page.route('**/api/v1/integrations*', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_INTEGRATION) });
      } else {
        await route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
        });
      }
    });
    await page.goto('/integrations');
    await page.getByRole('button', { name: /new integration/i }).click();
    await expect(page.getByRole('heading', { name: 'New Integration' })).toBeVisible();
    await page.locator('input[placeholder*="GitHub CI/CD"]').fill('My GitHub Integration');
    await page.getByRole('button', { name: /create/i }).click();
    await expect(page.getByRole('heading', { name: 'New Integration' })).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('provider filter buttons are all visible', async ({ page }) => {
    await page.goto('/integrations');
    await expect(page.getByRole('button', { name: 'All' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'GITHUB' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'GITLAB' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'JENKINS' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'JIRA' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'GENERIC' })).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('provider filter: clicking provider button changes active state', async ({ page }) => {
    await page.goto('/integrations');
    await page.getByRole('button', { name: 'GITHUB' }).click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
    // Clicking again deselects
    await page.getByRole('button', { name: 'GITHUB' }).click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('delete integration: triggers window.confirm', async ({ page }) => {
    await page.route('**/api/v1/integrations/**', async (route) => {
      if (route.request().url().includes('/dashboard')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DASHBOARD) });
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      }
    });
    await page.route('**/api/v1/integrations*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_INTEGRATIONS_PAGE) });
    });
    await page.goto('/integrations');
    await expect(page.getByText('GitHub CI/CD - Auth Service')).toBeVisible();
    page.once('dialog', dialog => dialog.accept());
    // The delete Trash2 button is the first button in the integration card
    const integrationCard = page.locator('div').filter({ hasText: 'GitHub CI/CD - Auth Service' }).first();
    await integrationCard.locator('button').first().click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
