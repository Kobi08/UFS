# UniCore December 3 — Safe Integration Branch

This branch merges **existing** frontend code and backend-db work while preserving the project's Express service/repository/Prisma architecture.

## Verified code boundary

- React frontend: demo mode has simulated assets, booking, maintenance, QR and dashboard workflows; this is not database-backed.
- Real backend: health and authentication (login/me/logout) use the existing User, Organization, RevokedToken Prisma schema/repositories. Actual database success still requires local verification.
- Assets: GET/POST business logic and fake-repository tests are retained, but Asset/AssetCategory/Location Prisma models and repositories are absent from the examined GitHub branches.
- To fix Node ERR_MODULE_NOT_FOUND without faking persistence, `backend/routes/assets.routes.js` temporarily returns HTTP **503 ASSET_PERSISTENCE_NOT_READY** for authenticated/authorized, valid asset requests. Unauthorized requests continue to get 401/403. The existing `assets.dependencies.js` file is kept for Member 3 integration, but not imported by the route yet.

## Commands on Windows

Backend (PowerShell in `backend/`):
1. `npm.cmd ci`
2. Set a local, ignored `.env` with `DATABASE_URL` for **localhost/unicore_dev** or (if that is unavailable) **localhost/unicore_test**, with the real PostgreSQL username/password and `?schema=public`. A valid JWT secret must be at least 32 bytes; do not commit secrets. `DB_USER` is the user's actual PostgreSQL username, not a placeholder.
3. Add synthetic `UNICORE_EVAL_EMAIL`, `UNICORE_EVAL_PASSWORD` (>=12 chars), and optionally `UNICORE_EVAL_ROLE=ASSET_MANAGER` and `UNICORE_EVAL_ORGANIZATION` to this ignored `.env`. If (and only if) using `unicore_test`, add `UNICORE_EVAL_ALLOW_TEST_DB=YES` as explicit consent to create a synthetic evaluation user in the test database. Do not run other DB integration suites against demo records you need to keep.
4. Run `npx.cmd prisma generate`; `npx.cmd prisma migrate status`. If P1000 occurs, use psql/pgAdmin to check credentials first; the seed script cannot resolve P1000. Ask Member 3 before changing migration state. `DATABASE_URL` set in the current terminal overrides `.env`; clear it with `set DATABASE_URL=` in CMD if outdated.
5. `npm.cmd run eval:seed` (creates a synthetic account only if absent, within the explicitly allowed local database).
6. `npm.cmd start` (terminal A).
7. `npm.cmd run eval:smoke` (terminal B): health, login, /me, logout, revoked JWT rejection.

Frontend (PowerShell in `frontend/`):
- `npm.cmd ci`
- `npm.cmd run dev` for **real PostgreSQL-backed auth** (Vite forwards /api to localhost:3000); inventory remains 503.
- `npm.cmd run dev:demo` for **clearly labelled interactive simulation** on the same source project (no PostgreSQL required).

Do not run demo and live mode simultaneously on the same default port without using the URLs printed by Vite.

## Member 3 → Member 1 integration contract

Member 3 adds real `Asset`, `AssetCategory`, `Location` models and migrations consistent with the existing API contract. Supply:
- `assetRepository.findMany({filters,skip,take})`, `count({filters})`, `create({data})`
- `categoryRepository.findByIdInOrganization({id,organizationId})`
- `locationRepository.findByIdInOrganization({id,organizationId})`
- Composite organization + asset-code uniqueness, organization-scoped relations, seeded examples and DB tests.

Member 1 updates `backend/config/assets.dependencies.js` to inject all 3 repositories and swaps the two temporary handlers in `assets.routes.js` for existing `assetController.listAssets` and `assetController.createAsset`. Then verify API endpoints, role boundaries, cross-org access, 400 and 409 errors, and the new frontend live integration. No new architectural layer is needed.

## Evaluation statement

“This is our integrated React/Express/Prisma project. Live login and role context use PostgreSQL. Asset, maintenance and booking interactions are demonstrated in an explicitly separate frontend prototype until their persistence endpoints are integrated.”
