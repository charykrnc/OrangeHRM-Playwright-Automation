import { expect, type Locator, type Page } from '@playwright/test';

export class FilterForm {
  constructor(
    private readonly page: Page,
    private readonly form: Locator,
    private readonly expandButton?: Locator
  ) {}

  async ensureVisible(): Promise<void> {
    if (!(await this.form.isVisible()) && this.expandButton) {
      await this.expandButton.click();
    }

    await expect(this.form).toBeVisible();
  }

  async fillField(label: string, value: string): Promise<void> {
    await this.field(label).fill(value);
  }

  async selectOption(label: string, value: string): Promise<void> {
    const group = this.group(label);

    await group.locator('.oxd-select-text').click();
    await this.page.locator('.oxd-select-dropdown:visible')
      .getByText(value, { exact: true })
      .click();
  }

  async submit(buttonName = 'Search'): Promise<void> {
    await this.form.getByRole('button', { name: buttonName, exact: true }).click();
  }

  async expectNoResults(): Promise<void> {
    await expect(
      this.page.getByText('No Records Found', { exact: true }).first()
    ).toBeVisible();
  }

  async expectNoAutocompleteMatch(
    label: string,
    value: string,
    timeout?: number
  ): Promise<void> {
    await this.fillField(label, value);

    const noRecords = this.page.getByRole('option', {
      name: 'No Records Found',
      exact: true
    });

    if (timeout === undefined) {
      await expect(noRecords).toBeVisible();
    } else {
      await expect(noRecords).toBeVisible({ timeout });
    }
  }

  private field(label: string): Locator {
    return this.group(label).locator('input').first();
  }

  private group(label: string): Locator {
    return this.form.locator('.oxd-input-group').filter({
      has: this.page.getByText(label, { exact: true })
    });
  }
}
