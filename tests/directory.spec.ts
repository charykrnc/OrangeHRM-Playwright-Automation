import { moduleAutocompleteTestData } from '../testdata/module-autocomplete-data';
import { runModuleAutocompleteFlow } from './helpers/module-autocomplete-flow';
import { test } from './fixtures';

const runSuffix = Date.now().toString(36);
const moduleConfig = {
  path: '/web/index.php/directory/viewDirectory',
  heading: 'Directory',
  fieldLabel: 'Employee Name',
  hasCollapsibleFilter: true
};

moduleAutocompleteTestData.directory.forEach((employeeName, index) => {
  const uniqueName = `${employeeName}_${runSuffix}`;
  const id = `DIR-${String(index + 1).padStart(3, '0')}`;

  test(`${id} - reject an unknown employee in Directory search`, async ({ page }) => {
    await runModuleAutocompleteFlow(page, moduleConfig, uniqueName, {
      openStepTitle: 'Open Employee Directory',
      openDescription: 'Open the Directory and display its employee filters.',
      openExpected: 'The Directory heading and filter form are visible.',
      autocompleteStepTitle: 'Check Directory employee autocomplete',
      searchDescription: 'Search for a unique employee name not present in the demo.'
    });
  });
});
