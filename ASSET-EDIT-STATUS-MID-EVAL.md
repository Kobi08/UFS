# UniCore — Live asset editing and status changes

Feature branch: feature/mid-eval-asset-edit-status-20261202 (based on photo-themed PR #7).

## Scope (existing architecture only)

- PATCH /api/v1/assets/:assetId updates permitted metadata only.
- PATCH /api/v1/assets/:assetId/status updates operational status only.
- Both routes reuse bearerAuth → requirePermission(assets:edit) → params/body Zod validation → assetController → assetService → assetRepository → existing Prisma Asset model.
- EDIT_ASSETS permission is assigned only to ASSET_MANAGER and ADMINISTRATOR, matching the accepted API contract.
- Metadata: assetCode, name, description, categoryId, locationId, manufacturer, model, serialNumber. All optional for PATCH; empty patch rejected; nullable descriptive fields can be cleared with null.
- organizationId, asset id, QR token, image metadata, timestamps and operationalStatus cannot be submitted to the metadata PATCH.
- Service validates supplied category/location in same organization. Repository scopes updateMany by asset ID and authenticated organization. Duplicate asset codes return HTTP 409.
- Operational statuses: OPERATIONAL, UNAVAILABLE, UNDER_MAINTENANCE, RETIRED. Contract defines retired as permanently withdrawn: once RETIRED, attempts to reactivate return HTTP 409 (ASSET_RETIRED), but the record stays available.
- Optimistic compare on status write prevents stale concurrent status changes (409 ASSET_STATUS_CONFLICT).
- No Asset schema or migration change in this feature. Asset photo API and existing data untouched.

## Premium UI (existing theme unchanged)

- Live /assets/:id/edit now reuses original PageHeader, Field, uc-two-panels, uc-wf-form, AssetArtwork, StatusBadge, and existing CSS.
- Live /assets/:id adds original uc-action 'Edit asset' and a separate Field/status selector with a themed two-step retirement confirmation.
- Original demo AssetForm.jsx and AssetDetails.jsx are unchanged; the original Grid/Table/Stack directory stays intact.
- 'Save changes' updates metadata via PATCH and returns to the same asset detail; status changes via separate PATCH and refresh the details/list.

## CI and user proof

- GitHub Actions uses disposable PostgreSQL 16; backend tests, full asset integration with image retained, role/tenant/status tests, frontend tests/lint, live and demo builds.
- To verify on Windows: from repo root git fetch origin, git switch --track origin/feature/mid-eval-asset-edit-status-20261202 (or git switch feature/mid-eval-asset-edit-status-20261202 if branch already local). Preserve local modifications first.
- In backend: npm.cmd ci; npx.cmd prisma generate; npx.cmd prisma migrate status; npm.cmd start.
- No new migration is required by this feature. Apply older pending Asset/Image migrations only after DB backup and Member 3 review; do not run migrate reset or db push.
- In frontend: npm.cmd ci; npm.cmd run dev.
- Log in as synthetic Asset Manager; Assets → view an asset → Edit asset → update name/location → Save changes → refresh → search the new name. Then change status to UNAVAILABLE and use the original status filter to verify.
- For RETIRED demonstration use a disposable sample asset; it is intentionally permanent.
- To demonstrate authorization, a Standard User may view assets but is denied metadata/status edits (403).
- Do not claim live booking or maintenance workflow is implemented; no automatic cancellations/repair-status transitions are available yet.
- Local browser behavior and current user's unicore_test DB remain to be user-verified even if isolated CI passes.

## Project decisions

- This implements the two existing API contract PATCH endpoints, with no new architectural layer.
- Because the contract says RETIRED is permanently withdrawn, reactivation is blocked.
- Changing a status does not silently alter hypothetical bookings or maintenance records. Their real modules must be integrated separately and validated against the contract.
