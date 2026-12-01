# API integration matrix

## Evidence scope

Backend source inspected from **Kobi08/UFS at a6fc626** (full SHA `a6fc62671ca8d109a2c297626f6d2915664b6ea1`). Main resolved to that commit during the 13 November source inspection. This is a pinned integration baseline, not a claim that GitHub cannot change after inspection. No backend branch was merged or modified. The backend-db branch is not assumed present.

Source references:
- https://github.com/Kobi08/UFS/blob/a6fc626/backend/routes/auth.routes.js
- https://github.com/Kobi08/UFS/blob/a6fc626/backend/controller/auth.controller.js
- https://github.com/Kobi08/UFS/blob/a6fc626/backend/service/auth.service.js
- https://github.com/Kobi08/UFS/blob/a6fc626/backend/routes/assets.routes.js
- https://github.com/Kobi08/UFS/blob/a6fc626/backend/controller/asset.controller.js
- https://github.com/Kobi08/UFS/blob/a6fc626/backend/midleware/requireAuth.js
- https://github.com/Kobi08/UFS/blob/a6fc626/backend/prisma/schema.prisma

## Every implemented network call

| Method | Endpoint | Frontend function | Request / successful response | Authentication | Classification |
|---|---|---|---|---|---|
| POST | `/api/v1/auth/login` | `services/authApi.js: login` | JSON `{email,password}` → `{data:{accessToken,tokenType:"Bearer",expiresIn:900,user:{id,name,email}}}` | No prior bearer sent | Connected but unverified against real server; source wired |
| GET | `/api/v1/auth/me` | `services/authApi.js: currentUser` | `{data:{id,name,email,activeOrganization:{id,name,role}}}` | Bearer | Connected but unverified against real server; source wired |
| POST | `/api/v1/auth/logout` | `services/authApi.js: logout` | No JSON body → `{data:{message}}` | Bearer; backend revokes token | Connected but unverified against real server; source wired |
| GET | `/api/v1/assets?page=1&limit=10` | `services/assetsApi.js: fetchAssets` | `{data:[],meta:{page,limit,total,totalPages}}` at pinned commit | Bearer sent | Connected but unverified; backend placeholder with auth blocker |

`fetchAssets` accepts `page`, `limit`, optional `search`, and AbortSignal. The current UI does not advertise live search/filter support because the mounted controller ignores inventory queries. The API's search interface is prepared, not proven implemented.

All calls use `services/apiClient.js`. There is no Axios and no second fetch implementation. Configurable base URL is an origin or origin prefix, **without `/api/v1`**, because service paths include that prefix. Default is relative requests; Vite proxies `/api` to `http://localhost:3000`. Direct cross-origin live requests require backend CORS. Vite's dev proxy does not configure production hosting.

## Missing capabilities

| Feature | Demo implementation | Live service interface | Backend status at inspected commit |
|---|---|---|---|
| Asset details/create/update | DemoWorkspaceProvider + asset pages | `pendingServices.assets` | Not implemented on mounted routes |
| Bookings / availability / approval | DemoWorkspaceProvider + BookingPages | `pendingServices.bookings` | Not implemented |
| Maintenance / technician workflow | DemoWorkspaceProvider + MaintenancePages | `pendingServices.maintenance` | Not implemented |
| Locations / categories / people / organization writes | DemoWorkspaceProvider + ManagementPages | `pendingServices.management` | Not implemented |
| Public asset lookup | PublicAsset safe demo projection | `pendingServices.publicAsset` | Not implemented |
| Profile update / password changes | No pretend operation | None | Not implemented |

Pending interfaces reject with 501/NOT_IMPLEMENTED and contain **no invented URLs**. Demo operations are **Mocked**, with explicit local-only notices. There are **no integrations classified Connected and tested against the actual backend/database** in this delivery. Transport tests use controlled synthetic responses.

## Authentication lifecycle

Login succeeds only after both login and `/me` validate. The bearer is held in React memory only, never localStorage/sessionStorage, URLs or console output. Full reload requires a new login. There is no refresh-token endpoint in the inspected contract. Expiry uses the response's lifetime, measured from login-request start, plus focus/visibility checks. Authenticated 401 clears the session; login 401 remains an inline credentials error. A 403 preserves the session and becomes an API error. Logout clears local state even if revocation fails; the sign-in page warns when revocation could not be confirmed.

Roles come exclusively from `/me.activeOrganization.role` in live mode. Demo role switching is not mounted in live mode. Frontend route/navigation rules are UX only; backend authorization remains mandatory.

## Errors and cancellation

ApiError preserves HTTP status, error code/message, and optional field errors. Network failures produce NETWORK_ERROR; malformed successful JSON produces INVALID_RESPONSE; AbortError is propagated. No retry of mutations occurs automatically. `useRequest` aborts replaced/unmounted loads, ignores stale results, shows loading and a slow notice after 4 seconds, and exposes explicit retry. There is no global request timeout. Login uses a disabled submit button and inline failure; no artificial success.

## Critical asset blocker

`assets.routes.js` mounts `requireAuth` and the placeholder `listAssets`. `requireAuth` checks `req.user`, but this route does not install the bearer decoder that populates it. A real request may therefore receive 401 and expire the frontend session. A separate controller factory in the source is not evidence that it is mounted. Fix this on the backend and verify the real schema before enabling more live asset capabilities.
