import { expect, type Locator, type Page } from '@playwright/test';
import { FilterForm } from './components/FilterForm';

export interface AdminUserFilters {
  username: string;
  role?: string;
  status?: string;
}

export class AdminUsersPage {
  private readonly page: Page;
  private readonly filters: FilterForm;

  constructor(page: Page) {
    this.page = page;
    const filterArea = page.locator('.oxd-table-filter');
    this.filters = new FilterForm(
      page,
      filterArea.locator('.oxd-form'),
      filterArea.locator('button.oxd-icon-button').first()
    );
  }

  async navigate(): Promise<void> {
    await this.page.goto('/web/index.php/admin/viewSystemUsers');
    await expect(this.page.getByRole('heading', { name: 'System Users' })).toBeVisible();
    await this.filters.ensureVisible();
    await expect(this.page.locator('.oxd-table-body .oxd-table-row').first()).toBeVisible({
      timeout: 20000
    });
  }

  async search(filters: AdminUserFilters): Promise<void> {
    await this.filters.fillField('Username', filters.username);

    if (filters.role) {
      await this.filters.selectOption('User Role', filters.role);
    }

    if (filters.status) {
      await this.filters.selectOption('Status', filters.status);
    }

    await this.filters.submit();
  }

  async expectNoResults(): Promise<void> {
    await this.filters.expectNoResults();
  }

  async expectNoEmployeeNameSuggestion(employeeName: string): Promise<void> {
    await this.filters.expectNoAutocompleteMatch('Employee Name', employeeName);
  }

  async expectSingleUsername(username: string): Promise<void> {
    const rows = this.page.locator('.oxd-table-body .oxd-table-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(username);
  }
}
