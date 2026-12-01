# UNICORE — December 3 live asset evaluation

Branch: feature/mid-eval-live-assets-20261202, based on integration/mid-eval-2026-12-03.

## Scope
- PostgreSQL AssetCategory, Location, Asset and AssetOperationalStatus enum via additive migration.
- Existing Express layered architecture: Bearer auth → permission → Zod → controller → service → repository → Prisma.
- Real API: GET /api/v1/assets (page/search/status/tenant); GET /api/v1/assets/options (narrow reference endpoint for React form); GET /api/v1/assets/:assetId (UUID validation, 404 cross-organization); POST /api/v1/assets (manager/admin only, category/location ownership, 409 duplicate code).
- React live mode: asset list/search/status filter, registration, asset details, error/empty/loading handling.
- Demo-mode booking, maintenance, QR, and management remain simulated. An asset qrToken is persisted but the public QR API is NOT implemented.

## Migration warning
Member 3 owns Prisma. If Member 3 has unpushed Asset/Location/Category models or migrations, coordinate before adopting this new schema. The migration adds tables/enums/constraints and does NOT drop existing tables. Still, take a backup of unicore_test first. Never use migrate reset or db push just to make the demo work.

## Windows CMD — validation and run
1. At repo root, commit or preserve local changes. Run: git fetch origin
2. Switch: git switch --track origin/feature/mid-eval-live-assets-20261202 (if existing: git switch feature/mid-eval-live-assets-20261202)
3. Open backend directory, keep ignored .env containing the working localhost/unicore_test DATABASE_URL, the actual PostgreSQL username DB_USER, JWT_SECRET, UNICORE_EVAL_EMAIL, UNICORE_EVAL_PASSWORD and UNICORE_EVAL_ALLOW_TEST_DB=YES.
4. Run: npm.cmd ci
5. Run: npx.cmd prisma validate
6. Run: npx.cmd prisma generate
7. Run: npx.cmd prisma migrate status
8. AFTER schema review and backup, apply the additive migration: npx.cmd prisma migrate deploy
9. Run: npm.cmd run eval:assets:seed (idempotently inserts 3 synthetic categories, 3 locations and 3 sample assets scoped to evaluation user's organization).
10. Run: npm.cmd start (leave running).
11. In another backend terminal: npm.cmd run eval:assets:smoke (logs in, creates a synthetic asset, tests GET list/detail, tests duplicate 409). NOTE: writes one synthetic asset each time.
12. In a frontend terminal: npm.cmd ci ; npm.cmd run dev
13. Log in with the synthetic asset manager, open Assets, register a new asset, open details, refresh, search by code.
14. Test suites: backend npm.cmd test; frontend npm.cmd test, npm.cmd run lint, npm.cmd run build. Auth smoke: npm.cmd run eval:smoke.

If CMD inherited an old DATABASE_URL, clear it with: set DATABASE_URL=
Never publish the .env, credentials or JWTs.

## End-to-end demo
Live login -> dashboard -> PostgreSQL asset directory -> new asset form -> persisted details -> refresh/search -> duplicate code 409. User must have ASSET_MANAGER or ADMINISTRATOR role for POST. Unauthorized/cross-organization accesses are blocked.

For simulated UI workflows, run frontend npm.cmd run dev:demo separately, and explicitly identify them as demo-only.

## Layers
- backend/routes/assets.routes.js: route and middleware order
- backend/midleware/: Bearer, authorization, Zod validation
- backend/controller/asset.controller.js: HTTP status and JSON responses
- backend/service/asset.service.js: business rules and reference checks
- backend/repository/asset.repository.js, category.repository.js, location.repository.js: scoped Prisma queries
- backend/prisma/: models and migration, org/code uniqueness and same-org category/location relations
- frontend/src/services/assetsApi.js and frontend/src/pages/LivePages.jsx / LiveAssetWorkflow.jsx: live requests and screens

## Remaining work
- Full PostgreSQL migration, local integration smoke and browser tests not yet observed.
- /assets/options is the smallest required new endpoint; final naming should be reviewed with Member 3.
- Hierarchical locations, typed category custom fields, asset PATCH, public QR, bookings, maintenance persistence remain pending.
- Never claim that frontend demo-mode mutations are stored in the database.
