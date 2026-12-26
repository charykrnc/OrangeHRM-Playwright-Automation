import { expect, type Page } from '@playwright/test';
import { FilterForm } from './components/FilterForm';

export interface EmployeeFilters {
  employeeId: string;
  employmentStatus?: string;
  include?: string;
}

export class PimEmployeePage {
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
    await this.page.goto('/web/index.php/pim/viewEmployeeList');
    await expect(this.page.getByRole('heading', { name: 'Employee Information' })).toBeVisible();
    await this.filters.ensureVisible();
    await expect(this.page.locator('.oxd-table-body .oxd-table-row').first()).toBeVisible({
      timeout: 20000
    });
  }

  async search(filters: EmployeeFilters): Promise<void> {
    await this.filters.fillField('Employee Id', filters.employeeId);

    if (filters.employmentStatus) {
      await this.filters.selectOption('Employment Status', filters.employmentStatus);
    }

    if (filters.include) {
      await this.filters.selectOption('Include', filters.include);
    }

    await this.filters.submit();
  }

  async expectNoResults(): Promise<void> {
    await this.filters.expectNoResults();
  }

  async expectNoEmployeeNameSuggestion(employeeName: string): Promise<void> {
    await this.filters.expectNoAutocompleteMatch('Employee Name', employeeName);
  }
}
