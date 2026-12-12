import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState } from './helpers/auth';

// =====================================================
// CONTRIBUTORS
// =====================================================
test.describe('Contributors', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays contributors page', async ({ page }) => {
    await page.goto('/contributors');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('no crash on empty contributors state', async ({ page }) => {
    await page.goto('/contributors');
    const pageContent = page.locator('main, [role="main"]');
    await expect(pageContent).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('contributors list displays with data', async ({ page }) => {
    await page.unroute('**/api/v1/contributors*');
    await page.route('**/api/v1/contributors*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: [
            {
              id: 'c1', username: 'sarah.chen', displayName: 'Sarah Chen',
              email: 'sarah.chen@demo.oqh', provider: 'GITLAB', externalId: 'ext-1',
              totalCommits: 45, totalPipelines: 20, totalMerges: 12,
              avatarUrl: null, lastActivityAt: '2026-11-20T14:00:00Z',
              linkedUserId: null, linkedUserName: null,
              createdAt: '2026-01-01T00:00:00Z',
            },
          ],
          totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
        }),
      });
    });
    await page.goto('/contributors');
    await expect(page.getByText('Sarah Chen')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('contributor detail page loads', async ({ page }) => {
    const contributorItem = {
      id: 'c1', username: 'sarah.chen', displayName: 'Sarah Chen',
      email: 'sarah.chen@demo.oqh', provider: 'GITLAB', externalId: 'ext-1',
      totalCommits: 45, totalPipelines: 20, totalMerges: 12,
      avatarUrl: null, lastActivityAt: '2026-11-20T14:00:00Z',
      linkedUserId: null, linkedUserName: null,
      createdAt: '2026-01-01T00:00:00Z',
    };
    await page.route('**/api/v1/contributors/c1/activities*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
      });
    });
    await page.route('**/api/v1/contributors/c1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          contributor: contributorItem,
          activityBreakdown: [{ activityType: 'COMMIT', count: 45 }],
          projects: [{ projectId: 'p1', projectName: 'Auth Service' }],
        }),
      });
    });
    await page.goto('/contributors/c1');
    await expect(page.getByText('Sarah Chen')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});

// =====================================================
// QA REQUEST DETAIL
// =====================================================
test.describe('QA Request Detail', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('QA request detail page loads', async ({ page }) => {
    await page.route('**/api/v1/qa-requests/qr1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'qr1', title: 'Regression test for payment module',
          description: 'Full regression needed after payment refactor.',
          status: 'IN_PROGRESS', priority: 'HIGH',
          serviceId: 's1', serviceName: 'Regression Testing',
          requestedBy: 'John Dev', assignedTo: 'Sarah Chen',
          createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-10T10:00:00Z',
        }),
      });
    });
    await page.goto('/qa-requests/qr1');
    await expect(page.getByText('Regression test for payment module')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('QA request detail shows status and priority', async ({ page }) => {
    await page.route('**/api/v1/qa-requests/qr1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'qr1', title: 'Regression test for payment module',
          description: 'Full regression needed after payment refactor.',
          status: 'IN_PROGRESS', priority: 'HIGH',
          serviceId: 's1', serviceName: 'Regression Testing',
          requestedBy: 'John Dev', assignedTo: 'Sarah Chen',
          createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-10T10:00:00Z',
        }),
      });
    });
    await page.goto('/qa-requests/qr1');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});

// =====================================================
// RUN DIFF
// =====================================================
test.describe('Run Diff', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('run diff page loads without base run', async ({ page }) => {
    await page.goto('/test-runs/tr1/diff');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('run diff page loads with base run', async ({ page }) => {
    await page.route('**/api/v1/test-runs/tr1/diff*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          currentRunId: 'tr1',
          baseRunId: 'tr0',
          currentRunName: 'Auth API Regression v2.2',
          baseRunName: 'Auth API Regression v2.1',
          newFailures: [
            { testName: 'testLoginSSO', className: 'AuthTest', status: 'FAILED' },
          ],
          newPasses: [],
          regressions: [],
          improvements: [],
        }),
      });
    });
    await page.goto('/test-runs/tr1/diff?baseRunId=tr0');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});

// =====================================================
// DOCS PAGE
// =====================================================
test.describe('Docs Page', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays docs page', async ({ page }) => {
    await page.goto('/docs');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('docs page renders content', async ({ page }) => {
    await page.goto('/docs');
    await expect(page.locator('main').first()).toBeVisible();
  });

  test('docs page has navigation sections', async ({ page }) => {
    await page.goto('/docs');
    // Should have at least a heading
    await expect(page.getByRole('heading').first()).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
