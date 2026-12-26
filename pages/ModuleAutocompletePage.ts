import { expect, type Page } from '@playwright/test';
import { FilterForm } from './components/FilterForm';

export interface ModuleAutocompleteConfig {
  path: string;
  heading: string;
  fieldLabel: string;
  hasCollapsibleFilter: boolean;
}

export class ModuleAutocompletePage {
  private readonly page: Page;
  private readonly config: ModuleAutocompleteConfig;
  private readonly filters: FilterForm;

  constructor(page: Page, config: ModuleAutocompleteConfig) {
    this.page = page;
    this.config = config;
    const filterArea = page.locator('.oxd-table-filter').last();
    const form = config.hasCollapsibleFilter
      ? filterArea.locator('.oxd-form')
      : page.locator('.oxd-form').last();
    const expandButton = config.hasCollapsibleFilter
      ? filterArea.locator('button.oxd-icon-button').first()
      : undefined;
    this.filters = new FilterForm(page, form, expandButton);
  }

  async navigate(): Promise<void> {
    await this.page.goto(this.config.path);
    await expect(
      this.page.getByRole('heading', { name: this.config.heading }).first()
    ).toBeVisible();
    await this.filters.ensureVisible();
  }

  async expectNoAutocompleteMatch(value: string): Promise<void> {
    await this.filters.expectNoAutocompleteMatch(
      this.config.fieldLabel,
      value,
      15000
    );
  }
}
