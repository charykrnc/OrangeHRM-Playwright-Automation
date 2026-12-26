# Runtime Validation Report

**Generated**: 2026-12-26
**Target**: OrangeHRM public demo (`https://opensource-demo.orangehrmlive.com`)

## Summary

| Step | Status | Exit Code | Details |
|---|---|---:|---|
| Startup | PASS | n/a | The public demo loaded and authenticated module pages were reachable during Chromium smoke tests. |
| Integration Tests | UNVERIFIED | n/a | No local service or backend integration tier is part of this browser-automation repository. |
| E2E Tests | PARTIAL | 0 | Four focused Admin/PIM filter scenarios passed in Chromium. |
| Test Discovery | PASS | 0 | `npm test -- --list --reporter=list` discovered 244 test instances across Chromium and Edge projects. |
| Type Check | PASS | 0 | Strict TypeScript check passed for the framework and test files. |

**Overall**: NEEDS_SIGNOFF — the focused scenarios passed, but the full 120-case Admin/PIM suite and Edge project were not run.

## Test Evidence

- Admin positive search: `ADM-001` — passed.
- Admin combined-filter negative search: `ADM-008` — passed.
- PIM employee-ID search: `PIM-001` — passed.
- PIM combined-filter search: `PIM-004` — passed.
- All four E2E smoke scenarios were read-only; no demo data was created, changed, or deleted.
- One early worker-auth attempt timed out while the public demo was slow; subsequent authentication succeeded for all four smoke tests.
- The initial Admin smoke exposed a race between the initial list request and the filter request. Both page objects now wait for the initial list to render before searching; the rerun passed.
- The full suite was not run to avoid sending 120 scenarios to the shared public demo in one run.

## Environment and Verdict

```text
environment:
  docker: UNAVAILABLE — no Docker command/daemon available; not required for the remote demo
  node: AVAILABLE — v26.13.1
  playwright: AVAILABLE — Playwright 1.65.1 with Chromium browser binaries installed
  infra-tier: NOT APPLICABLE — tests target the external public demo
  browser-tier: PRIMARY(Playwright) — Chromium smoke tests executed; Edge project not run
startup: PASS — external OrangeHRM pages loaded during the successful smoke tests
integration: UNVERIFIED — exit_code: N/A, passed: 0, failed: 0, skipped: 0; no integration tier is defined
e2e: PARTIAL — exit_code: 0, passed: 4, failed: 0; Admin search and PIM employee filtering; Edge and full-suite coverage remain unverified
overall: NEEDS_SIGNOFF — focused smoke validation passed; the complete suite was not executed
```
