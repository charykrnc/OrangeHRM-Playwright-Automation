import { test, type Page } from '@playwright/test';

export interface ReportStepDetails {
  description: string;
  expected: string;
  actual: string;
}

export async function reportStep<T>(
  page: Page,
  title: string,
  action: () => Promise<T>,
  details: ReportStepDetails
): Promise<T> {
  return test.step(title, async (step) => {
    let actual = details.actual;

    try {
      return await action();
    } catch (error) {
      actual =
        error instanceof Error ? `Failed: ${error.message}` : `Failed: ${String(error)}`;
      throw error;
    } finally {
      await step.attach('Step details', {
        body: JSON.stringify({ ...details, actual }),
        contentType: 'application/json'
      });
      await step.attach('Screenshot', {
        body: await page.screenshot(),
        contentType: 'image/png'
      });
    }
  });
}
