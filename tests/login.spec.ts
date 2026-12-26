import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/Loginpage';
import { reportStep } from '../utility/report-step';

test.describe('OrangeHRM Login Tests', () => {

  test('TC01 - Valid Login', async ({ page }) => {

    const loginPage = new LoginPage(page);

    await reportStep(
      page,
      'Open the OrangeHRM login page',
      async () => {
        await loginPage.navigate();
        await expect(loginPage.username).toBeVisible();
        await expect(loginPage.password).toBeVisible();
      },
      {
        description: 'Open the login page and confirm the credential fields render.',
        expected: 'Username and password fields are visible.',
        actual: 'The login page loaded with both credential fields visible.'
      }
    );

    await reportStep(
      page,
      'Sign in with valid credentials',
      () =>
        loginPage.login(
          (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.ORANGEHRM_USERNAME ?? 'Admin',
          (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.ORANGEHRM_PASSWORD ?? 'admin123'
        ),
      {
        description: 'Submit the configured valid account credentials without logging the password.',
        expected: 'The login form submits the credentials.',
        actual: 'Valid credentials were entered and submitted; the password was not recorded.'
      }
    );

    await reportStep(
      page,
      'Verify the Dashboard is displayed',
      () => expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible(),
      {
        description: 'Verify that successful authentication opens the dashboard.',
        expected: 'The Dashboard heading is visible.',
        actual: 'The Dashboard heading is visible after sign-in.'
      }
    );

  });

  test('TC02 - Invalid Login', async ({ page }) => {

    const loginPage = new LoginPage(page);

    await reportStep(
      page,
      'Open the OrangeHRM login page',
      async () => {
        await loginPage.navigate();
        await expect(loginPage.username).toBeVisible();
        await expect(loginPage.password).toBeVisible();
      },
      {
        description: 'Open the login page and confirm the credential fields render.',
        expected: 'Username and password fields are visible.',
        actual: 'The login page loaded with both credential fields visible.'
      }
    );

    await reportStep(
      page,
      'Submit invalid credentials',
      () => loginPage.login('invaliduser', 'wrongpassword'),
      {
        description: 'Submit an invalid test account without recording its credentials.',
        expected: 'The application rejects the login attempt.',
        actual: 'Invalid test credentials were submitted; credential values were not recorded.'
      }
    );

    await reportStep(
      page,
      'Verify the invalid-credentials message',
      () => expect(page.getByText('Invalid credentials')).toBeVisible(),
      {
        description: 'Confirm the application displays its invalid-login response.',
        expected: 'The Invalid credentials message is visible.',
        actual: 'The Invalid credentials message is visible.'
      }
    );

  });

});