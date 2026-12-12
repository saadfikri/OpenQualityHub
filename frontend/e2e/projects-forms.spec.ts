import { test, expect } from '@playwright/test';
import { mockApiRoutes, seedAuthState, MOCK_PROJECTS_PAGE_WITH_DATA } from './helpers/auth';

// =====================================================
// TEAMS CRUD
// =====================================================
test.describe('Teams CRUD', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays teams page heading', async ({ page }) => {
    await page.goto('/teams');
    await expect(page.getByRole('heading', { name: 'Teams', exact: true })).toBeVisible();
  });

  test('shows existing teams from mock', async ({ page }) => {
    await page.goto('/teams');
    await expect(page.getByText('Platform Team')).toBeVisible();
    await expect(page.getByText('Mobile Team')).toBeVisible();
  });

  test('New Team button opens modal with form', async ({ page }) => {
    await page.goto('/teams');
    await page.getByRole('button', { name: /new team/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'New Team' })).toBeVisible();
    await expect(page.getByLabel('Team Name')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('create team: fill form and submit closes modal', async ({ page }) => {
    await page.route('**/api/v1/teams*', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 201, contentType: 'application/json',
          body: JSON.stringify({
            id: 'new-t1', name: 'QA Team Alpha', description: 'New team',
            projectCount: 0, createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
          }),
        });
      } else {
        await route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({
            content: [{ id: 't1', name: 'Platform Team', description: 'Core', projectCount: 3, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }],
            totalElements: 1, totalPages: 1, size: 20, number: 0, first: true, last: true,
          }),
        });
      }
    });
    await page.goto('/teams');
    await page.getByRole('button', { name: /new team/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('Team Name').fill('QA Team Alpha');
    await page.getByRole('button', { name: /create/i }).click();
    // Modal should close after successful create
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('edit team: click edit button on Platform Team card opens modal with pre-filled name', async ({ page }) => {
    await page.goto('/teams');
    // Use `.grid > div` to target only direct card children (not outer ancestor divs)
    const platformTeamCard = page.locator('.grid > div').filter({ hasText: 'Platform Team' }).first();
    await platformTeamCard.locator('button').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Edit Team' })).toBeVisible();
    // Form should be pre-filled with existing team name
    await expect(page.getByLabel('Team Name')).toHaveValue('Platform Team');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('edit team: submit update closes modal', async ({ page }) => {
    await page.goto('/teams');
    const platformTeamCard = page.locator('.grid > div').filter({ hasText: 'Platform Team' }).first();
    await platformTeamCard.locator('button').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    // Change the team name
    await page.getByLabel('Team Name').fill('Platform Team Updated');
    await page.getByRole('button', { name: /update/i }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('delete team: button triggers confirm dialog', async ({ page }) => {
    await page.goto('/teams');
    const platformTeamCard = page.locator('div').filter({ hasText: 'Platform Team' }).first();
    // The second button in the card is delete
    const deleteBtn = platformTeamCard.locator('button').nth(1);
    page.once('dialog', dialog => dialog.accept());
    await deleteBtn.click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});

// =====================================================
// PROJECTS CRUD
// =====================================================
test.describe('Projects CRUD', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
    await seedAuthState(page);
  });

  test('displays projects page heading', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  });

  test('New Project button is enabled when teams exist', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('button', { name: /new project/i })).not.toBeDisabled();
  });

  test('New Project modal opens with Project Name, Description, Team fields', async ({ page }) => {
    await page.goto('/projects');
    await page.getByRole('button', { name: /new project/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'New Project' })).toBeVisible();
    await expect(page.getByLabel('Project Name')).toBeVisible();
    await expect(page.getByLabel('Description')).toBeVisible();
    await expect(page.locator('select#teamId')).toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('create project: fill form and submit closes modal', async ({ page }) => {
    await page.route('**/api/v1/projects*', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 201, contentType: 'application/json',
          body: JSON.stringify({
            id: 'new-p1', name: 'New Test Project', description: '',
            teamId: 't1', teamName: 'Platform Team', status: 'ACTIVE', testRunCount: 0,
            createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
          }),
        });
      } else {
        await route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, size: 20, number: 0, first: true, last: true }),
        });
      }
    });
    await page.goto('/projects');
    await page.getByRole('button', { name: /new project/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('Project Name').fill('New Test Project');
    // Select first available team
    await page.locator('select#teamId').selectOption({ index: 1 });
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('edit project: opens modal with pre-filled project name', async ({ page }) => {
    await page.route('**/api/v1/projects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PROJECTS_PAGE_WITH_DATA) });
    });
    await page.goto('/projects');
    await expect(page.getByText('Auth Service')).toBeVisible();
    // Click edit button for first project
    await page.locator('tbody tr').first().getByRole('button').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Edit Project' })).toBeVisible();
    await expect(page.getByLabel('Project Name')).toHaveValue('Auth Service');
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });

  test('delete project: triggers confirm dialog', async ({ page }) => {
    await page.route('**/api/v1/projects*', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PROJECTS_PAGE_WITH_DATA) });
    });
    await page.goto('/projects');
    await expect(page.getByText('Auth Service')).toBeVisible();
    page.once('dialog', dialog => dialog.accept());
    // Click delete button (second button in first row)
    await page.locator('tbody tr').first().getByRole('button').nth(1).click();
    await expect(page.locator('text=Something went wrong')).not.toBeVisible();
  });
});
