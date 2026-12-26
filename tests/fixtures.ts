import { test as base, expect, type BrowserContext } from '@playwright/test';
import { LoginPage } from '../pages/Loginpage';

type WorkerFixtures = {
  workerStorageState: Awaited<ReturnType<BrowserContext['storageState']>>;
};

export const test = base.extend<{}, WorkerFixtures>({
  workerStorageState: [async ({ browser }, use) => {
    const context = await browser.newContext();

    try {
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      await loginPage.navigate();
      await loginPage.login(
        process.env.ORANGEHRM_USERNAME ?? 'Admin',
        process.env.ORANGEHRM_PASSWORD ?? 'admin123'
      );
      await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({
        timeout: 20000
      });

      await use(await context.storageState());
    } finally {
      await context.close();
    }
  }, { scope: 'worker', timeout: 60000 }],
  storageState: async ({ workerStorageState }, use) => {
    await use(workerStorageState);
  }
});

export { expect };
