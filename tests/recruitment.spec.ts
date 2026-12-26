import { moduleAutocompleteTestData } from '../testdata/module-autocomplete-data';
import { runModuleAutocompleteFlow } from './helpers/module-autocomplete-flow';
import { test } from './fixtures';

const runSuffix = Date.now().toString(36);
const moduleConfig = {
  path: '/web/index.php/recruitment/viewCandidates',
  heading: 'Candidates',
  fieldLabel: 'Candidate Name',
  hasCollapsibleFilter: true
};

moduleAutocompleteTestData.recruitment.forEach((candidateName, index) => {
  const uniqueName = `${candidateName}_${runSuffix}`;
  const id = `REC-${String(index + 1).padStart(3, '0')}`;

  test(`${id} - reject an unknown candidate in Recruitment search`, async ({ page }) => {
    await runModuleAutocompleteFlow(page, moduleConfig, uniqueName, {
      openStepTitle: 'Open Recruitment Candidates',
      openDescription: 'Open the Candidates list and display its filters.',
      openExpected: 'The Candidates heading and filter form are visible.',
      autocompleteStepTitle: 'Check Candidate Name autocomplete',
      searchDescription: 'Search for a unique candidate name not present in the demo.'
    });
  });
});
