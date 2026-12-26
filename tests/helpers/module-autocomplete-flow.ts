import type { Page } from '@playwright/test';
import {
  ModuleAutocompletePage,
  type ModuleAutocompleteConfig
} from '../../pages/ModuleAutocompletePage';
import { reportStep } from '../../utility/report-step';

export interface ModuleAutocompleteFlowText {
  openStepTitle: string;
  openDescription: string;
  openExpected: string;
  autocompleteStepTitle: string;
  searchDescription: string;
}

export async function runModuleAutocompleteFlow(
  page: Page,
  config: ModuleAutocompleteConfig,
  value: string,
  text: ModuleAutocompleteFlowText
): Promise<void> {
  const modulePage = new ModuleAutocompletePage(page, config);
  const autocompleteExpected = 'The autocomplete shows No Records Found.';

  await reportStep(
    page,
    text.openStepTitle,
    () => modulePage.navigate(),
    {
      description: text.openDescription,
      expected: text.openExpected,
      actual: text.openExpected
    }
  );

  await reportStep(
    page,
    text.autocompleteStepTitle,
    () => modulePage.expectNoAutocompleteMatch(value),
    {
      description: text.searchDescription,
      expected: autocompleteExpected,
      actual: autocompleteExpected
    }
  );
}
