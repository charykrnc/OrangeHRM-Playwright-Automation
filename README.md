# OrangeHRM Playwright Automation

## Run the tests

```powershell
npm test
```

Playwright writes its standard HTML report to `playwright-report`, JUnit XML to
`test-results/results.xml`, and a standalone summary to `custom-report`.
For a single test, the summary filename uses its test title; for multiple
tests, it uses their test case IDs joined with underscores. Both filename
formats include the run date and total execution duration, for example
`TC02 - Invalid Login_2026-12-26_12.34s.html`.

## Live test progress

During `npm test` and in the GitHub Actions run logs, each test prints a
`[RUNNING]` line when it starts and a status line (`[PASSED]`, `[FAILED]`,
`[SKIPPED]`, etc.) when that attempt finishes. The lines include the browser
project, worker, and retry attempt. GitHub Actions also annotates failures.
After each workflow run, download the `playwright-test-reports` artifact for
the HTML, JUnit, and custom reports.

## Reusable page methods

Shared OrangeHRM filter interactions are implemented in
[`pages/components/FilterForm.ts`](./pages/components/FilterForm.ts). It
provides methods to reveal a collapsed filter form, fill labeled fields, select
dropdown options, submit searches, and verify empty results or autocomplete
matches. The Admin, PIM, and module autocomplete page objects reuse this
component while keeping module-specific navigation and search behavior in
their own page objects.
The five module autocomplete specs also share the same reported test flow in
[`tests/helpers/module-autocomplete-flow.ts`](./tests/helpers/module-autocomplete-flow.ts),
while keeping each module's test IDs, data, and step labels in its spec.

## Add readable execution steps

Wrap user-visible actions and assertions with `reportStep` from
[`utility/report-step.ts`](./utility/report-step.ts). Supply a description,
expected result, and actual result. Each step records those fields, its status,
start time, duration, and a screenshot, including when the action fails:

```typescript
await reportStep(
  page,
  'Verify the dashboard',
  () => expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible(),
  {
    description: 'Confirm the user reached the dashboard.',
    expected: 'Dashboard heading is visible.',
    actual: 'Dashboard heading is visible.'
  }
);
```

Use test titles such as `TC01 - Valid Login` to show a stable test case ID.
Set `REPORT_TITLE` and `TEST_ENVIRONMENT` to customize the report heading and
environment label. The report shows whether tests actually overlapped
(parallel vs. sequential), peak concurrent tests, configured and used workers,
and worker names beside each test case. Failed steps are highlighted in red.
Reports are self-contained so they can be shared as a single HTML file. The
OrangeHRM and Capgemini logo assets are kept in
[`utility/assets`](./utility/assets) and embedded into each report. They come
from the [OrangeHRM demo](https://opensource-demo.orangehrmlive.com/web/images/ohrm_branding.png)
and [Capgemini's official site](https://www.capgemini.com/wp-content/themes/capgemini2025/assets/images/capgeminiBlue.svg);
follow their brand guidelines when sharing reports externally.

## Admin and PIM coverage

The data-driven suites provide 80 Admin cases, 80 PIM cases, and 20 cases each
for Leave, Time, Recruitment, Directory, and Claim (260 total). Test inputs are
maintained under [`testdata`](./testdata/); page interactions are in the
module-specific page objects under [`pages`](./pages/). The cases cover user
and employee searches, autocomplete no-match behavior, and combinations of
role, status, employment-status, and employee-scope filters. They are
read-only and do not create, update, or delete demo records.

The module suites use a worker-scoped authenticated storage state to avoid
logging in for every data row. Configure `ORANGEHRM_USERNAME` and
`ORANGEHRM_PASSWORD` to override the public demo credentials. To run one
module in Chromium:

```powershell
npx playwright test tests/admin.spec.ts --project=chromium
npx playwright test tests/pim.spec.ts --project=chromium
npx playwright test tests/leave.spec.ts --project=chromium
npx playwright test tests/time.spec.ts --project=chromium
npx playwright test tests/recruitment.spec.ts --project=chromium
npx playwright test tests/directory.spec.ts --project=chromium
npx playwright test tests/claim.spec.ts --project=chromium
```
