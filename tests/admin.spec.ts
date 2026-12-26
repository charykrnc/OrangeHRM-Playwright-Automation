import { reportStep } from '../utility/report-step';
import { AdminUsersPage, type AdminUserFilters } from '../pages/AdminUsersPage';
import { adminPimTestData } from '../testdata/admin-pim-data';
import { expect, test } from './fixtures';

const adminData = adminPimTestData.admin;
const runSuffix = Date.now().toString(36);

function addAdminCase(
  id: string,
  description: string,
  filters: AdminUserFilters,
  expectedUsername?: string
): void {
  test(`${id} - ${description}`, async ({ page }) => {
    const adminPage = new AdminUsersPage(page);
    const filterDescription = [
      `username=${filters.username}`,
      filters.role ? `role=${filters.role}` : undefined,
      filters.status ? `status=${filters.status}` : undefined
    ].filter(Boolean).join(', ');

    await reportStep(
      page,
      'Open Admin system users',
      () => adminPage.navigate(),
      {
        description: 'Open Admin user management and display its search filters.',
        expected: 'The System Users heading and filter form are visible.',
        actual: 'The System Users page and filter form are visible.'
      }
    );

    await reportStep(
      page,
      `Search system users (${filterDescription})`,
      async () => {
        await adminPage.search(filters);
        if (expectedUsername) {
          await adminPage.expectSingleUsername(expectedUsername);
        } else {
          await adminPage.expectNoResults();
        }
      },
      {
        description: 'Apply the requested Admin filters and verify the matching result state.',
        expected: expectedUsername
          ? `Exactly one row for username ${expectedUsername} is displayed.`
          : 'The table displays No Records Found.',
        actual: expectedUsername
          ? `Exactly one row for username ${expectedUsername} is displayed.`
          : 'The table displays No Records Found.'
      }
    );
  });
}

const knownAdminFilters = [
  { username: adminData.knownUsername },
  { username: adminData.knownUsername, role: adminData.knownRole },
  { username: adminData.knownUsername, status: adminData.knownStatus },
  {
    username: adminData.knownUsername,
    role: adminData.knownRole,
    status: adminData.knownStatus
  }
] satisfies AdminUserFilters[];

knownAdminFilters.forEach((filters, index) => {
  addAdminCase(
    `ADM-${String(index + 1).padStart(3, '0')}`,
    [
      'find the known Admin user',
      'find the Admin user by username and role',
      'find the Admin user by username and status',
      'find the Admin user with all filters'
    ][index],
    filters,
    adminData.knownUsername
  );
});

adminData.missingUsernames.forEach((username, index) => {
  const uniqueUsername = `${username}_${runSuffix}`;
  const role = adminData.roles[index % adminData.roles.length];
  const status = adminData.statuses[index % adminData.statuses.length];
  const firstCase = 5 + index * 4;

  addAdminCase(
    `ADM-${String(firstCase).padStart(3, '0')}`,
    'reject an unknown username',
    { username: uniqueUsername }
  );
  addAdminCase(
    `ADM-${String(firstCase + 1).padStart(3, '0')}`,
    `reject an unknown username with ${role} role`,
    { username: uniqueUsername, role }
  );
  addAdminCase(
    `ADM-${String(firstCase + 2).padStart(3, '0')}`,
    `reject an unknown username with ${status} status`,
    { username: uniqueUsername, status }
  );
  addAdminCase(
    `ADM-${String(firstCase + 3).padStart(3, '0')}`,
    `reject an unknown username with ${role} role and ${status} status`,
    { username: uniqueUsername, role, status }
  );
});

adminData.missingEmployeeNames.forEach((employeeName, index) => {
  const uniqueEmployeeName = `${employeeName}_${runSuffix}`;
  const id = `ADM-${String(81 + index).padStart(3, '0')}`;

  test(`${id} - show no autocomplete match for an unknown employee`, async ({ page }) => {
    const adminPage = new AdminUsersPage(page);

    await reportStep(
      page,
      'Open Admin system users',
      () => adminPage.navigate(),
      {
        description: 'Open Admin user management and display its search filters.',
        expected: 'The System Users heading and filter form are visible.',
        actual: 'The System Users page and filter form are visible.'
      }
    );

    await reportStep(
      page,
      'Check Employee Name autocomplete',
      () => adminPage.expectNoEmployeeNameSuggestion(uniqueEmployeeName),
      {
        description: 'Enter a unique employee name that is not present in the demo data.',
        expected: 'The autocomplete list displays No Records Found.',
        actual: 'The autocomplete list displays No Records Found.'
      }
    );
  });
});
