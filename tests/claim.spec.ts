import { moduleAutocompleteTestData } from '../testdata/module-autocomplete-data';
import { runModuleAutocompleteFlow } from './helpers/module-autocomplete-flow';
import { test } from './fixtures';

const runSuffix = Date.now().toString(36);
const moduleConfig = {
  path: '/web/index.php/claim/viewAssignClaim',
  heading: 'Employee Claims',
  fieldLabel: 'Employee Name',
  hasCollapsibleFilter: true
};

moduleAutocompleteTestData.claim.forEach((employeeName, index) => {
  const uniqueName = `${employeeName}_${runSuffix}`;
  const id = `CLM-${String(index + 1).padStart(3, '0')}`;

  test(`${id} - reject an unknown employee in Claim search`, async ({ page }) => {
    await runModuleAutocompleteFlow(page, moduleConfig, uniqueName, {
      openStepTitle: 'Open Employee Claims',
      openDescription: 'Open Employee Claims and display its filters.',
      openExpected: 'The Employee Claims heading and filter form are visible.',
      autocompleteStepTitle: 'Check Claim employee autocomplete',
      searchDescription: 'Search for a unique employee name not present in the demo.'
    });
  });
});
