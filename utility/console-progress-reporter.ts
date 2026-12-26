import process from 'node:process';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult
} from '@playwright/test/reporter';

type TestStatus =
  | 'PASSED'
  | 'FAILED'
  | 'TIMED OUT'
  | 'SKIPPED'
  | 'INTERRUPTED'
  | 'FLAKY'
  | 'EXPECTED FAILURE';

function getAttemptStatus(result: TestResult): TestStatus {
  switch (result.status) {
    case 'passed':
      return 'PASSED';
    case 'failed':
      return 'FAILED';
    case 'timedOut':
      return 'TIMED OUT';
    case 'skipped':
      return 'SKIPPED';
    case 'interrupted':
      return 'INTERRUPTED';
  }
}

function getFinalStatus(test: TestCase, result: TestResult): TestStatus {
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

  return getAttemptStatus(result);
}

export default class ConsoleProgressReporter implements Reporter {
  private readonly finalStatuses = new Map<string, TestStatus>();
  private totalTests = 0;

  onBegin(config: FullConfig, suite: Suite): void {
    this.totalTests = suite.allTests().length;
    this.write(
      `Playwright run started: ${this.totalTests} tests, ${config.workers} workers.`
    );
  }

  onTestBegin(test: TestCase, result: TestResult): void {
    const project = test.parent.project()?.name ?? 'default';
    this.write(
      `[RUNNING] [${project}] [Worker ${result.workerIndex + 1}] ` +
      `[Attempt ${result.retry + 1}] ${test.title}`
    );
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const project = test.parent.project()?.name ?? 'default';
    const worker = `Worker ${result.workerIndex + 1}`;
    const attemptStatus = getAttemptStatus(result);

    this.finalStatuses.set(
      `${test.id}:${project}`,
      getFinalStatus(test, result)
    );
    this.write(
      `[${attemptStatus}] [${project}] [${worker}] ` +
      `[Attempt ${result.retry + 1}] ${test.title} (${result.duration} ms)`
    );
  }

  onEnd(result: FullResult): void {
    if (this.finalStatuses.size === 0) {
      this.write(
        `Playwright run ${result.status.toUpperCase()}: ` +
        `no tests executed (${this.totalTests} discovered).`
      );
      return;
    }

    const counts = new Map<TestStatus, number>();

    for (const status of this.finalStatuses.values()) {
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }

    const summary = [...counts.entries()]
      .map(([status, count]) => `${status}: ${count}`)
      .join(' | ');

    this.write(
      `Playwright run ${result.status.toUpperCase()}: ` +
      `${this.finalStatuses.size}/${this.totalTests} tests completed` +
      (summary ? ` | ${summary}` : '')
    );
  }

  private write(message: string): void {
    process.stdout.write(`${message}\n`);
  }
}
