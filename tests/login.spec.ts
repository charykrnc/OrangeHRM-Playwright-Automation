import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

test.describe('OrangeHRM Login Tests', () => {

  test('TC01 - Valid Login', async ({ page }) => {

    const loginPage = new LoginPage(page);

    await loginPage.navigate();

    await loginPage.login(
      process.env.ORANGEHRM_USERNAME ?? 'Admin',
      process.env.ORANGEHRM_PASSWORD ?? ''
    );

    await expect(
      page.getByRole('heading', { name: 'Dashboard' })
    ).toBeVisible();

  });

  test('TC02 - Invalid Login', async ({ page }) => {

    const loginPage = new LoginPage(page);

    await loginPage.navigate();

    await loginPage.login('invaliduser', 'wrongpassword');

    await expect(
      page.getByText('Invalid credentials')
    ).toBeVisible();

  });

});