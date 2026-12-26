import { PimEmployeePage, type EmployeeFilters } from '../pages/PimEmployeePage';
import { adminPimTestData } from '../testdata/admin-pim-data';
import { expect, test } from './fixtures';
import { reportStep } from '../utility/report-step';

const pimData = adminPimTestData.pim;
const runSuffix = Date.now().toString(36);

function addPimCase(id: string, description: string, filters: EmployeeFilters): void {
  test(`${id} - ${description}`, async ({ page }) => {
    const pimPage = new PimEmployeePage(page);
    const filterDescription = [
      `employeeId=${filters.employeeId}`,
      filters.employmentStatus ? `status=${filters.employmentStatus}` : undefined,
      filters.include ? `include=${filters.include}` : undefined
    ].filter(Boolean).join(', ');

    await reportStep(
      page,
      'Open PIM employee list',
      () => pimPage.navigate(),
      {
        description: 'Open PIM Employee List and display its search filters.',
        expected: 'The Employee Information heading and filter form are visible.',
        actual: 'The Employee Information page and filter form are visible.'
      }
    );

    await reportStep(
      page,
      `Search employees (${filterDescription})`,
      async () => {
        await pimPage.search(filters);
        await pimPage.expectNoResults();
      },
      {
        description: 'Apply the employee filters and verify that the unused test ID is not present.',
        expected: 'The table displays No Records Found.',
        actual: 'The table displays No Records Found.'
      }
    );
  });
}

pimData.missingEmployeeIds.forEach((employeeId, index) => {
  const employmentStatus = pimData.employmentStatuses[index % pimData.employmentStatuses.length];
  const include = pimData.includeOptions[index % pimData.includeOptions.length];
  const firstCase = index * 4 + 1;

  addPimCase(
    `PIM-${String(firstCase).padStart(3, '0')}`,
    'return no employee for an unused ID',
    { employeeId }
  );
  addPimCase(
    `PIM-${String(firstCase + 1).padStart(3, '0')}`,
    `return no employee for an unused ID and ${employmentStatus} status`,
    { employeeId, employmentStatus }
  );
  addPimCase(
    `PIM-${String(firstCase + 2).padStart(3, '0')}`,
    `return no employee for an unused ID and ${include}`,
    { employeeId, include }
  );
  addPimCase(
    `PIM-${String(firstCase + 3).padStart(3, '0')}`,
    `return no employee for an unused ID with status and include filters`,
    { employeeId, employmentStatus, include }
  );
});

pimData.missingEmployeeNames.forEach((employeeName, index) => {
  const uniqueEmployeeName = `${employeeName}_${runSuffix}`;
  const id = `PIM-${String(61 + index).padStart(3, '0')}`;

  test(`${id} - show no autocomplete match for an unknown employee`, async ({ page }) => {
    const pimPage = new PimEmployeePage(page);

    await reportStep(
      page,
      'Open PIM employee list',
      () => pimPage.navigate(),
      {
        description: 'Open PIM Employee List and display its search filters.',
        expected: 'The Employee Information heading and filter form are visible.',
        actual: 'The Employee Information page and filter form are visible.'
      }
    );

    await reportStep(
      page,
      'Check Employee Name autocomplete',
      () => pimPage.expectNoEmployeeNameSuggestion(uniqueEmployeeName),
      {
        description: 'Enter a unique employee name that is not present in the demo data.',
        expected: 'The autocomplete list displays No Records Found.',
        actual: 'The autocomplete list displays No Records Found.'
      }
    );
  });
});
