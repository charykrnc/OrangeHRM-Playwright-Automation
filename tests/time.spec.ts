import { moduleAutocompleteTestData } from '../testdata/module-autocomplete-data';
import { runModuleAutocompleteFlow } from './helpers/module-autocomplete-flow';
import { test } from './fixtures';

const runSuffix = Date.now().toString(36);
const moduleConfig = {
  path: '/web/index.php/time/viewEmployeeTimesheet',
  heading: 'Select Employee',
  fieldLabel: 'Employee Name',
  hasCollapsibleFilter: false
};

moduleAutocompleteTestData.time.forEach((employeeName, index) => {
  const uniqueName = `${employeeName}_${runSuffix}`;
  const id = `TIM-${String(index + 1).padStart(3, '0')}`;

  test(`${id} - reject an unknown employee in Timesheets`, async ({ page }) => {
    await runModuleAutocompleteFlow(page, moduleConfig, uniqueName, {
      openStepTitle: 'Open Time Timesheets',
      openDescription: 'Open the employee timesheet selector.',
      openExpected: 'The Select Employee heading and employee field are visible.',
      autocompleteStepTitle: 'Check Timesheet employee autocomplete',
      searchDescription: 'Search for a unique employee name not present in the demo.'
    });
  });
});
