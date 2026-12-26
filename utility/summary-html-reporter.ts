import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import type {
  FullConfig,
  FullResult,
  Reporter,
  TestCase,
  TestResult,
  TestStep
} from '@playwright/test/reporter';

interface ReporterOptions {
  outputDir?: string;
  title?: string;
}

interface StepReportDetails {
  description: string;
  expected: string;
  actual: string;
}

interface ReportTest {
  id: string;
  title: string;
  suite: string;
  project: string;
  workerName: string;
  status: string;
  startTime: Date;
  duration: number;
  steps: TestStep[];
  errors: string[];
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return entities[character];
  });
}

function collectTestSteps(steps: TestStep[]): TestStep[] {
  return steps.flatMap((step) => [
    ...(step.category === 'test.step' ? [step] : []),
    ...collectTestSteps(step.steps)
  ]);
}

function getPeakConcurrentTests(tests: ReportTest[]): number {
  const events = tests
    .filter((test) => test.status !== 'SKIPPED' && test.duration > 0)
    .flatMap((test) => {
      const start = test.startTime.getTime();
      return [
        { time: start, change: 1 },
        { time: start + test.duration, change: -1 }
      ];
    })
    .sort((left, right) => left.time - right.time || left.change - right.change);

  let activeTests = 0;
  let peakConcurrentTests = 0;

  for (const event of events) {
    activeTests += event.change;
    peakConcurrentTests = Math.max(peakConcurrentTests, activeTests);
  }

  return peakConcurrentTests;
}

function isStepReportDetails(value: unknown): value is StepReportDetails {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const details = value as Record<string, unknown>;
  return (
    typeof details.description === 'string' &&
    typeof details.expected === 'string' &&
    typeof details.actual === 'string'
  );
}

function formatDuration(duration: number): string {
  if (duration < 1000) {
    return `${duration} ms`;
  }

  return `${(duration / 1000).toFixed(2)} s`;
}

function formatDate(date: Date): string {
  return date.toLocaleString('en-GB');
}

function getStatus(test: TestCase, result: TestResult): string {
  const outcome = test.outcome();

  if (outcome === 'flaky') {
    return 'FLAKY';
  }
  if (outcome === 'skipped') {
    return 'SKIPPED';
  }
  if (outcome === 'expected' && result.status === 'failed') {
    return 'EXPECTED FAILURE';
  }
  if (result.status === 'timedOut') {
    return 'TIMED OUT';
  }

  return result.status.toUpperCase();
}

export default class SummaryHtmlReporter implements Reporter {
  private readonly outputDir: string;
  private readonly title: string;
  private readonly tests = new Map<string, ReportTest>();
  private readonly workersUsed = new Set<string>();
  private startedAt = new Date();
  private environment = 'Local';
  private configuredWorkers = 1;

  constructor(options: ReporterOptions = {}) {
    this.outputDir = path.resolve(process.cwd(), options.outputDir ?? 'custom-report');
    this.title =
      options.title ??
      process.env.REPORT_TITLE ??
      'Playwright Automation Summary Report';
  }

  onBegin(config: FullConfig): void {
    this.startedAt = new Date();
    this.environment = process.env.TEST_ENVIRONMENT ?? 'Local';
    this.configuredWorkers = config.workers;

    if (config.projects.length === 0) {
      throw new Error('No Playwright projects are configured for this report.');
    }
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const testId = test.title.match(/^(TC[\w-]+|[A-Z]{2,5}-\d+)/i)?.[1] ?? test.title;
    const suite = test.parent.titlePath().filter(Boolean).join(' > ');
    const project = test.parent.project()?.name ?? 'default';
    const workerName = `Worker ${result.workerIndex + 1} (${project})`;

    if (result.status !== 'skipped') {
      this.workersUsed.add(workerName);
    }

    this.tests.set(`${test.id}:${project}`, {
      id: testId,
      title: test.title,
      suite,
      project,
      workerName,
      status: getStatus(test, result),
      startTime: result.startTime,
      duration: result.duration,
      steps: collectTestSteps(result.steps),
      errors: result.errors
        .map((error) => error.message)
        .filter((message): message is string => Boolean(message))
    });
  }

  async onEnd(result: FullResult): Promise<void> {
    const tests = [...this.tests.values()];
    if (tests.length === 0) {
      console.log('No tests executed; custom summary report was not generated.');
      return;
    }

    const passed = tests.filter((test) => test.status === 'PASSED').length;
    const failed = tests.filter((test) =>
      ['FAILED', 'TIMED OUT', 'INTERRUPTED'].includes(test.status)
    ).length;
    const skipped = tests.filter((test) => test.status === 'SKIPPED').length;
    const flaky = tests.filter((test) => test.status === 'FLAKY').length;
    const expectedFailures = tests.filter(
      (test) => test.status === 'EXPECTED FAILURE'
    ).length;
    const peakConcurrentTests = getPeakConcurrentTests(tests);
    const workerNames = [...this.workersUsed].sort((left, right) => {
      const leftIndex = Number(left.match(/^Worker (\d+)/)?.[1] ?? 0);
      const rightIndex = Number(right.match(/^Worker (\d+)/)?.[1] ?? 0);
      return leftIndex - rightIndex || left.localeCompare(right);
    });

    const testCards = await Promise.all(
      tests.map((test, index) => this.renderTest(test, index + 1))
    );

    const totalDuration = Date.now() - this.startedAt.getTime();
    const reportDate = new Date();
    const reportName = this.createReportName(tests, reportDate, totalDuration);
    const [orangeHrmLogo, capgeminiLogo] = await Promise.all([
      this.loadLogo('orangehrm-logo.png', 'image/png'),
      this.loadLogo('capgemini-logo.svg', 'image/svg+xml')
    ]);
    const html = this.renderReport({
      tests: testCards.join('\n'),
      passed,
      failed,
      skipped,
      flaky,
      expectedFailures,
      status: result.status.toUpperCase(),
      totalDuration,
      reportDate,
      parallelExecution: peakConcurrentTests > 1,
      peakConcurrentTests,
      configuredWorkers: this.configuredWorkers,
      workerNames,
      orangeHrmLogo,
      capgeminiLogo
    });

    await mkdir(this.outputDir, { recursive: true });
    await writeFile(path.join(this.outputDir, reportName), html, 'utf8');
    console.log(`\nStep summary report: ${path.join(this.outputDir, reportName)}`);
  }

  private createReportName(
    tests: ReportTest[],
    date: Date,
    duration: number
  ): string {
    const testCaseIds = [...new Set(tests.map((test) => test.id))];
    const name =
      testCaseIds.length === 1
        ? tests[0].title
        : testCaseIds.length > 1
          ? testCaseIds.length <= 5
            ? testCaseIds.join('_')
            : `${testCaseIds.slice(0, 3).join('_')}_and_${testCaseIds.length - 3}_more_tests`
          : 'Playwright-Report';
    const safeName = name
      .replace(/[<>:"|?*]/g, '_')
      .replace(/[\/\\]/g, '_')
      .trim()
      .replace(/[. ]+$/g, '');
    const pad = (value: number) => String(value).padStart(2, '0');
    const datePart =
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const durationPart = `${(duration / 1000).toFixed(2)}s`;

    return `${safeName || 'Playwright-Report'}_${datePart}_${durationPart}.html`;
  }

  private async loadLogo(fileName: string, contentType: string): Promise<string> {
    const logoPath = path.join(process.cwd(), 'utility', 'assets', fileName);
    const image = await readFile(logoPath);

    return `data:${contentType};base64,${image.toString('base64')}`;
  }

  private async renderTest(test: ReportTest, number: number): Promise<string> {
    const rows = await Promise.all(
      test.steps.map(async (step, index) => {
        const detailsAttachment = step.attachments.find(
          (attachment) => attachment.name === 'Step details'
        );
        const details = detailsAttachment
          ? this.parseStepDetails(
              await this.readAttachment(detailsAttachment, test.title),
              step.title
            )
          : {
              description: step.title,
              expected: 'Not supplied.',
              actual:
                step.error?.message ?? 'Step completed without a reported actual result.'
            };
        const screenshot = step.attachments.find((attachment) =>
          attachment.contentType.startsWith('image/')
        );
        let evidence = '<span class="muted">No screenshot</span>';

        if (screenshot) {
          const body = await this.readAttachment(screenshot, test.title);
          const imageUrl = `data:${screenshot.contentType};base64,${body.toString('base64')}`;
          evidence = `<details class="screenshot">
            <summary>Screenshot: ${escapeHtml(step.title)}</summary>
            <img src="${imageUrl}" alt="Screenshot for ${escapeHtml(step.title)}">
          </details>`;
        }

        const status = step.error ? 'FAILED' : 'PASSED';

        const rowClass = status === 'FAILED' ? ' class="failed-step"' : '';

        return `<tr${rowClass}>
          <td>${index + 1}</td>
          <td>${escapeHtml(step.title)}</td>
          <td>${escapeHtml(details.description)}</td>
          <td>${escapeHtml(details.expected)}</td>
          <td>${escapeHtml(details.actual)}</td>
          <td><span class="badge ${status.toLowerCase()}">${status}</span></td>
          <td>${escapeHtml(formatDate(step.startTime))}</td>
          <td>${escapeHtml(formatDuration(step.duration))}</td>
          <td>${evidence}</td>
        </tr>`;
      })
    );

    const stepTable =
      rows.length > 0
        ? `<div class="table-wrap"><table>
            <thead><tr><th>#</th><th>Step</th><th>Description</th><th>Expected</th><th>Actual</th><th>Status</th><th>Start time</th><th>Duration</th><th>Screenshot</th></tr></thead>
            <tbody>${rows.join('\n')}</tbody>
          </table></div>`
        : '<p class="muted">No report steps. Wrap test actions with reportStep() to include them.</p>';
    const errors =
      test.errors.length > 0
        ? `<pre class="error">${test.errors.map(escapeHtml).join('\n')}</pre>`
        : '';

    return `<details class="test-card">
      <summary>
        <span class="case-title">
          <span class="case-title-text"><strong>${number}. ${escapeHtml(test.id)}</strong> — ${escapeHtml(test.title)}</span>
          <span class="browser-badge">Browser: ${escapeHtml(test.project)}</span>
          <span class="worker-badge">${escapeHtml(test.workerName)}</span>
        </span>
        <span class="step-count">${test.steps.length} steps</span>
        <span class="badge ${test.status.toLowerCase().replaceAll(' ', '-')}">${escapeHtml(test.status)}</span>
      </summary>
      <div class="test-meta">
        <span>${escapeHtml(test.suite)}</span>
        <span>Started: ${escapeHtml(formatDate(test.startTime))}</span>
        <span>Duration: ${escapeHtml(formatDuration(test.duration))}</span>
      </div>
      ${stepTable}
      ${errors}
    </details>`;
  }

  private async readAttachment(
    attachment: TestStep['attachments'][number],
    testTitle: string
  ): Promise<Buffer> {
    const body =
      attachment.body ??
      (attachment.path ? await readFile(attachment.path) : undefined);

    if (!body) {
      throw new Error(
        `Attachment "${attachment.name}" for "${testTitle}" has no readable content.`
      );
    }

    return body;
  }

  private parseStepDetails(body: Buffer, stepTitle: string): StepReportDetails {
    const value: unknown = JSON.parse(body.toString('utf8'));

    if (!isStepReportDetails(value)) {
      throw new Error(`Step details for "${stepTitle}" have an invalid format.`);
    }

    return value;
  }

  private renderReport(data: {
    tests: string;
    passed: number;
    failed: number;
    skipped: number;
    flaky: number;
    expectedFailures: number;
    status: string;
    totalDuration: number;
    reportDate: Date;
    parallelExecution: boolean;
    peakConcurrentTests: number;
    configuredWorkers: number;
    workerNames: string[];
    orangeHrmLogo: string;
    capgeminiLogo: string;
  }): string {
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(this.title)}</title>
  <style>
    :root { color-scheme: light; font: 14px/1.5 "Segoe UI", Arial, sans-serif; color: #172033; background: #f3f5f9; }
    * { box-sizing: border-box; }
    body { margin: 0; }
    header { padding: 28px max(24px, calc((100% - 1180px) / 2)); background: #102b55; color: white; }
    .brand-logos { display: flex; align-items: center; gap: 24px; width: fit-content; max-width: 100%; margin-bottom: 18px; padding: 8px 14px; border-radius: 8px; background: white; }
    .brand-logos img { display: block; width: auto; height: 40px; max-width: 190px; object-fit: contain; }
    header h1 { margin: 0 0 8px; font-size: 25px; }
    header p { margin: 0; color: #d8e4f4; }
    main { max-width: 1180px; margin: 24px auto; padding: 0 20px 40px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 20px; }
    .stat, .test-card { background: white; border: 1px solid #e0e5ed; border-radius: 8px; }
    .stat { padding: 16px; }
    .stat strong { display: block; font-size: 24px; }
    .stat span { color: #596579; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin: 24px 0 12px; }
    .toolbar h2 { margin: 0; font-size: 19px; }
    input { width: min(100%, 320px); padding: 9px 12px; border: 1px solid #c9d1dd; border-radius: 6px; font: inherit; }
    .test-card { margin: 10px 0; overflow: hidden; }
    summary { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 14px 16px; cursor: pointer; }
    summary:hover { background: #f8faff; }
    .test-card > summary { list-style: none; }
    .test-card > summary::-webkit-details-marker { display: none; }
    .test-card > summary::before { content: '+'; display: inline-grid; flex: 0 0 24px; place-items: center; width: 24px; height: 24px; border: 1px solid #c9d1dd; border-radius: 5px; color: #175cd3; font-size: 18px; font-weight: 600; line-height: 1; }
    .test-card[open] > summary::before { content: '−'; }
    .case-title { display: flex; flex: 1; align-items: center; flex-wrap: nowrap; gap: 10px; min-width: 0; }
    .case-title-text { overflow: hidden; min-width: 0; text-overflow: ellipsis; white-space: nowrap; }
    .browser-badge { display: inline-block; padding: 3px 9px; border-radius: 999px; background: #eaf1fb; color: #175cd3; font-size: 11px; font-weight: 700; white-space: nowrap; }
    .worker-badge { display: inline-block; padding: 3px 9px; border-radius: 999px; background: #f0eafb; color: #6941c6; font-size: 11px; font-weight: 700; white-space: nowrap; }
    .step-count { color: #596579; font-size: 12px; white-space: nowrap; }
    .test-meta { display: flex; flex-wrap: wrap; gap: 8px 20px; padding: 0 16px 12px; color: #596579; font-size: 12px; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px 12px; border-top: 1px solid #e5e9f0; text-align: left; vertical-align: top; min-width: 110px; }
    td:nth-child(1), td:nth-child(6), td:nth-child(7), td:nth-child(8) { white-space: nowrap; }
    td:nth-child(9) { min-width: 100px; }
    th { background: #f6f8fb; color: #455168; font-size: 12px; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; background: #e8edf5; color: #344054; font-size: 11px; font-weight: 700; white-space: nowrap; }
    .passed { background: #e4f5eb; color: #167342; }
    .failed, .timed-out, .interrupted, .expected-failure { background: #ffebeb; color: #b42318; }
    .failed-step td { background: #fff0ee; color: #912018; }
    .failed-step td:first-child { box-shadow: inset 4px 0 #d92d20; }
    .skipped { background: #fff4d6; color: #8a5b00; }
    .flaky { background: #fff0da; color: #995500; }
    .evidence { color: #175cd3; font-weight: 600; }
    .screenshot summary { display: inline-block; padding: 0; color: #175cd3; font-weight: 600; }
    .screenshot img { display: block; max-width: min(720px, 70vw); max-height: 70vh; margin-top: 8px; border: 1px solid #d0d5dd; border-radius: 6px; }
    .error { margin: 12px 16px 16px; padding: 12px; overflow-x: auto; border-radius: 6px; background: #fff1f0; color: #912018; white-space: pre-wrap; }
    .muted { color: #748094; }
    footer { margin-top: 20px; color: #748094; font-size: 12px; }
    @media (max-width: 600px) { header { padding: 22px 20px; } .brand-logos { gap: 14px; } .brand-logos img { height: 30px; max-width: 140px; } main { padding: 0 12px 28px; } .test-card > summary { gap: 8px; padding: 12px 10px; } .case-title { gap: 6px; } .case-title-text { max-width: 30vw; } .browser-badge, .worker-badge { padding: 3px 6px; font-size: 10px; } .toolbar { align-items: flex-start; flex-direction: column; } }
  </style>
</head>
<body>
  <header>
    <div class="brand-logos" aria-label="OrangeHRM and Capgemini">
      <img src="${data.orangeHrmLogo}" alt="OrangeHRM">
      <img src="${data.capgeminiLogo}" alt="Capgemini">
    </div>
    <h1>${escapeHtml(this.title)}</h1>
    <p>Environment: ${escapeHtml(this.environment)} &nbsp;|&nbsp; Overall: ${escapeHtml(data.status)} &nbsp;|&nbsp; Generated: ${escapeHtml(formatDate(data.reportDate))}</p>
    <p class="execution-meta">Parallel execution: ${data.parallelExecution ? 'Yes' : 'No'} (peak ${data.peakConcurrentTests} concurrent tests) &nbsp;|&nbsp; Workers used: ${data.workerNames.length} / ${data.configuredWorkers} configured &nbsp;|&nbsp; Worker names: ${escapeHtml(data.workerNames.join(', ') || 'None')}</p>
  </header>
  <main>
    <section class="summary" aria-label="Execution summary">
      <div class="stat"><strong>${this.tests.size}</strong><span>Tests executed</span></div>
      <div class="stat"><strong>${data.passed}</strong><span>Passed</span></div>
      <div class="stat"><strong>${data.failed}</strong><span>Failed</span></div>
      <div class="stat"><strong>${data.skipped}</strong><span>Skipped</span></div>
      <div class="stat"><strong>${data.flaky}</strong><span>Flaky</span></div>
      <div class="stat"><strong>${escapeHtml(formatDuration(data.totalDuration))}</strong><span>Total execution time</span></div>
    </section>
    ${
      data.expectedFailures > 0
        ? `<p>${data.expectedFailures} expected failure(s)</p>`
        : ''
    }
    <div class="toolbar">
      <h2>Test execution details</h2>
      <input id="filter" type="search" placeholder="Filter tests..." aria-label="Filter tests">
    </div>
    <section id="tests">${data.tests || '<p class="muted">No tests were executed.</p>'}</section>
    <footer>Screenshots are embedded in this HTML report. Keep credentials and sensitive test data out of test titles and step names.</footer>
  </main>
  <script>
    document.getElementById('filter').addEventListener('input', function (event) {
      const query = event.target.value.toLowerCase();
      document.querySelectorAll('.test-card').forEach(function (card) {
        card.hidden = !card.textContent.toLowerCase().includes(query);
      });
    });
  </script>
</body>
</html>`;
  }
}
