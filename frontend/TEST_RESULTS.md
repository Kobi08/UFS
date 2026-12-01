# Verification results

Delivery finalized 16 November 2026. Commands executed in the extracted frontend on Linux, Node v24.22.1. No Windows execution or real database login was performed.

| Check | Actual outcome |
|---|---|
| Dependency installation | Existing lockfile installed successfully; qrcode-generator added with matching lockfile |
| `npm run lint` | Passed, zero errors/warnings after resolving entrypoint fast-refresh declarations |
| `npm test` | Passed: 14 tests, 0 failures |
| `npm run build` | Passed: Vite 8.3.5 live build |
| `npm run build:demo` | Passed: Vite 8.3.5 demo build |
| Bundle split | Feature modules lazy-loaded; live output omits DemoWorkspaceProvider chunk |
| Source inspection | No core static prototype links or iframe dependency; original upload preserved |

An initial npm lint command accidentally ran from the parent workspace and failed because there was no package.json there. This was a working-directory error; the project commands above were run from the correct frontend root. Early lint issues and the dynamic-import warning were corrected before final builds. npm prints a host-level http-proxy configuration warning; it did not fail installation, lint, tests or builds.

## Automated coverage

`tests/contracts.test.js` verifies bearer/body construction, actual login envelope validation, no bearer on login, current-user organization requirement, 401/403/404/409/422/500 errors, field-error preservation, expiry callback rules, AbortError, network failure, malformed JSON, asset metadata/query/signal and explicit missing-capability errors.

`tests/workflows.test.js` verifies location cycles/missing parents, case-insensitive uniqueness, invalid time/date and future interval validation, absolute timestamp duration, owner/supervisor cancellation policy, and live navigation permissions/no state-preview link.

These are unit/contract tests with synthetic HTTP responses. They are not backend integration tests and do not exercise every React mutation or malicious-input case.

## Observed browser checks

Executed against the local React preview using browser interaction:

- Demo login and protected dashboard rendered; premium desktop login and dashboard inspected.
- Created QA Precision Meter in Add Asset; stable-ID details showed saved values.
- Created a booking and approved it under Supervisor; state updated to Approved.
- Found and corrected typed-time synchronization: input initially changed without summary. Retest showed 12:15 in input/clock/summary, then keyboard clock adjustment changed all to 13:00.
- Created maintenance issue on the new asset; manager assigned it; technician started and submitted repair notes; supervisor verified it. Ticket history progressed through each stage.
- Returned to asset detail and observed Operational after verification.
- Created a child location under Engineering Building and observed the hierarchy count and saved record.
- Opened command palette and navigated to the created resource.
- Public view rendered QR image and restricted fields, excluding private requester and repair-note data.
- Inspected 390px mobile login/dashboard in a temporary viewport fixture; opened drawer and observed focus on its first link. Hidden sidebar was removed from the closed accessibility view. The temporary fixture is excluded from delivery.
- Desktop dark theme rendered with preserved navy/cyan/pink visual identity.

The browser log inspection showed extension metadata errors, not an identified application exception in the inspected result. This is not a claim of an exhaustive console/network audit.

## Remaining verification

- Real PostgreSQL-backed login, current user, revocation and expiry; real API errors and CORS.
- Live inventory after backend middleware/placeholder fixes.
- Full role-by-role end-to-end regression and every management edit/archive edge case.
- Physical mobile devices, touch rotary dragging, QR scan/print quality, screen readers and browser compatibility.
- Slow/offline network emulation beyond the unit transport tests and showcase.
- Multi-tab persistence, long-session stability, performance profiling and security review.

A successful frontend build and demo workflow do not establish production readiness.
