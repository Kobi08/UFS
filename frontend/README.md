# UniCore — complete React frontend

A cohesive React + Vite source delivery preserving the approved premium UI. **31 screen routes**, including all 16 core screens, management, UI states and error pages. Explicit demo and live modes keep simulated records separate from real authentication.

## Run

```sh
npm ci
npm run dev:demo
```

Choose **Explore demo workspace**. To use real authentication instead, run `npm run dev` with your backend on port 3000. A browser reload clears the in-memory live session and requires sign-in again.

## Verify

```sh
npm run lint
npm test
npm run build
npm run build:demo
```

Read VSCODE_INSTALLATION_GUIDE.md before replacing an existing folder. The archive has a top-level `frontend/` directory. The complete original upload remains separate; no backend or Git changes were made.

## Documents

- FRONTEND_ARCHITECTURE.md — structure, routes, providers, design system and limitations.
- API_INTEGRATION_MATRIX.md — every actual call, source evidence and unavailable capabilities.
- FEATURE_COMPLETION_CHECKLIST.md — all screens and honest demo/live statuses.
- BACKEND_REQUIREMENTS_FOR_TEAM.md — required contracts and integration sequence.
- TEST_RESULTS.md — actual checks and what was not tested.
- VSCODE_INSTALLATION_GUIDE.md — PowerShell staging, backup, install and mode selection.

## Integration status

Login, current user and logout are implemented against source-verified contracts at backend commit a6fc626. They have not been tested against your running database. Asset listing calls the real endpoint, which is a placeholder with an authentication wiring blocker at that commit. Other workflows are usable in demo mode and explicitly unavailable in live mode.

This is a frontend demonstration and integration foundation, not a claim of production readiness. No successful PostgreSQL saves are simulated in live mode.
