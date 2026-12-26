import { moduleAutocompleteTestData } from '../testdata/module-autocomplete-data';
import { runModuleAutocompleteFlow } from './helpers/module-autocomplete-flow';
import { test } from './fixtures';

const runSuffix = Date.now().toString(36);
const moduleConfig = {
  path: '/web/index.php/leave/viewLeaveList',
  heading: 'Leave List',
  fieldLabel: 'Employee Name',
  hasCollapsibleFilter: true
};

moduleAutocompleteTestData.leave.forEach((employeeName, index) => {
  const uniqueName = `${employeeName}_${runSuffix}`;
  const id = `LEV-${String(index + 1).padStart(3, '0')}`;

  test(`${id} - reject an unknown employee in Leave search`, async ({ page }) => {
    await runModuleAutocompleteFlow(page, moduleConfig, uniqueName, {
      openStepTitle: 'Open Leave List',
      openDescription: 'Open the Leave List and display its filters.',
      openExpected: 'The Leave List heading and filter form are visible.',
      autocompleteStepTitle: 'Check Leave employee autocomplete',
      searchDescription: 'Search for a unique employee name not present in the demo.'
    });
  });
});
