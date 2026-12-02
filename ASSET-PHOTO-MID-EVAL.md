# UniCore — Local asset photo demo (December 3)

## Scope: one private local asset photo per item
- Authenticated user in the same organization can GET /api/v1/assets/:assetId/image.
- Asset Manager or Administrator can PUT /api/v1/assets/:assetId/image with RAW JPEG/PNG/WebP bytes (not a public URL).
- Up to 3 MB; file signatures checked. SVG and other formats rejected.
- Prisma stores only local filename, MIME and update date. File bytes live in backend/uploads/asset-images (ignored by Git), **not** PostgreSQL and **not** frontend/public.
- Original grid / table / sticky stack / detail artwork is retained; photo overlays the existing gradient/icon if available; old artwork appears if there is no photo.
- During asset registration you may optionally choose a photo; existing asset detail page also offers Upload / Replace. Real writes are allowed only to this asset's organization.

## IMPORTANT: local-only assets and backups
The photo is a file on the backend machine. Back up BOTH the PostgreSQL database and backend/uploads/asset-images if moving your demo to another laptop or rebuilding your computer. Simply cloning GitHub will NOT include uploaded images. Don't commit the uploads folder. This is appropriate for local evaluation, not a multi-server hosted application.

## Windows CMD instructions
1. Keep an uncommitted-work backup. Repo root: git fetch origin
2. git switch --track origin/feature/mid-eval-asset-photos-20261202
   (or git switch feature/mid-eval-asset-photos-20261202 if already local)
3. cd backend
4. npm.cmd ci
5. npx.cmd prisma validate
6. npx.cmd prisma generate
7. npx.cmd prisma migrate status
8. After Member 3 checks unpushed schema work and you back up unicore_test: npx.cmd prisma migrate deploy
9. npm.cmd start
10. Frontend terminal in frontend/: npm.cmd ci ; npm.cmd run dev
11. Log in as synthetic ASSET_MANAGER, open Assets, choose a seeded asset, upload a real PNG/JPEG/WebP, return to Grid/Table/Stack, refresh.
12. Try registering a new asset with a photo, then using Replace photo on its detail page.

## Backend design
- Reuses existing routes → bearer auth / permission → controller → asset service → scoped Prisma assetRepository.
- New assetImageStorage utility writes validated local binary files.
- GET binary requires logged-in role with VIEW_ASSETS and same organization (404 otherwise).
- PUT binary requires CREATE_ASSETS and same organization; invalid MIME 415, invalid byte signature 400, >3 MB 413.
- Frontend uses the existing memory-only JWT client with optional binary responses / raw body. Photo blobs are loaded with Authorization and browser object URLs, cleaned up when components unmount.
- No separate image server/service, public upload directory or third-party storage credentials.

## Boundaries
- No public unauthenticated photo endpoint.
- Only one active photo per asset; multiple-image gallery and hosted object storage are future requirements.
- Live booking/maintenance remain pending. The frontend demo-mode sample artworks remain intact.
- GitHub Actions validates isolated PostgreSQL image upload/replacement, tenant checks, frontend tests and both build modes; the user's local file storage and browser still require testing.
