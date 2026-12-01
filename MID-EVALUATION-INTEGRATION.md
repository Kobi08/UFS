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
2. Set a local, ignored `.env` with `DATABASE_URL` for **localhost/unicore_dev**, and a JWT secret of at least 32 bytes; do not commit secrets.
3. Add synthetic `UNICORE_EVAL_EMAIL`, `UNICORE_EVAL_PASSWORD` (>=12 chars), and optionally `UNICORE_EVAL_ROLE=ASSET_MANAGER` and `UNICORE_EVAL_ORGANIZATION` to this ignored `.env`.
4. `npx.cmd prisma generate`; `npx.cmd prisma migrate status`. Ask Member 3 before changing live DB migration state.
5. `npm.cmd run eval:seed` (creates synthetic account only if absent).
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
