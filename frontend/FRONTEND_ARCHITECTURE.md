# UniCore frontend architecture

## Source and scope

Working root: `/workspace/scratch/6897427048c3/complete-react/frontend`. Intended destination: `C:\UFS\UFS\frontend`. This is a separate extracted working copy of `upload/UniCore_Latest_Frontend.zip`, extended using its included premium prototype. The original ZIP was not overwritten. No access to your Windows C: drive is claimed.

The initial React ZIP had a premium shell/login, dashboard, static fixture directory/detail, booking/maintenance previews and static prototype links. This delivery replaces those links with React routes and adds centralized auth/transport, management forms, asset mutations, public QR and state handling. It is not the earlier read-only audit snapshot.

## Stack (lockfile versions)

| Package | Version |
|---|---|
| react | 19.3.1 |
| react-dom | 19.3.1 |
| react-router | 8.5.0 |
| qrcode-generator | 2.0.4 |
| vite | 8.3.5 |
| @vitejs/plugin-react | 6.1.2 |
| eslint | 10.13.0 |

JavaScript/JSX, plain CSS, native WebGL, native fetch, Node test runner. One added runtime dependency, qrcode-generator, generates a real QR matrix. No UI framework, Axios, Redux, charting package or large animation framework was added. Prettier was used as a temporary formatting tool, not a runtime dependency.

## Application composition

`index.html → src/main.jsx → ErrorBoundary → PremiumShell → BrowserRouter → AuthProvider → WorkspaceProvider → public routes / Protected → AppLayout → AppRoutes`.

- `app/Routes.jsx`: lazy feature modules, role gates, demo/live capability gates. Unknown paths render 404.
- `app/navigation.js`: role-aware sidebar and command palette destinations.
- `contexts/AuthProvider.jsx`: in-memory live session, login→me verification, logout, expiry. Demo entry exists only under explicit build configuration.
- `contexts/WorkspaceProvider.jsx`: demo provider is conditionally imported; live context contains server identity and no fixture records. Live build omits the demo provider chunk.
- `demo/DemoWorkspaceProvider.jsx`: browser-local fixture loading, validated mutations and connected business rules. All persistence uses the demo-specific versioned key.
- `demo/WorkspaceState.js`: shared context and legacy preview helpers retained to minimize migration risk. Its fixture identity helpers are used only by demo-gated pages.
- `services/`: token-scoped fetch client, auth functions, source-wired asset list, explicit unsupported interfaces.
- `hooks/useRequest.js`: cancellable loading, slow signal, retry and stale-result protection.
- `components/`: page headers, art, badges, form fields, QR, loading/error/empty states, dialogs, offline banner, error boundary.
- `pages/`: focused screens grouped by workflow; no embedded static app.
- `utils/validation.js`: pure date/time, hierarchy, uniqueness and cancellation rules with automated tests.

## Routing and screen status

| Screen | Route | Source under `src/` | Implemented UI/demo behavior | Live status |
|---|---|---|---|---|
| Login | /login | pages/Login.jsx | Demo entry; live login and /me; tilt, flip, password visibility | Auth source-wired; runtime unverified |
| Dashboard | /dashboard | pages/Dashboard.jsx; pages/LivePages.jsx | Shared demo metrics, health ring, navigation | Live session summary; no invented statistics |
| Asset Directory | /assets | pages/AssetDirectory.jsx; pages/LivePages.jsx | Demo search, filters, pagination, grid/table/stack | GET placeholder; actual errors/empty results |
| Asset Details | /assets/:id | pages/AssetDetails.jsx | Stable ID; booking, issue, edit and QR links | Unavailable |
| Add Asset | /assets/new | pages/AssetForm.jsx | Validated demo creation; category properties; manager/admin | Unavailable |
| Edit Asset | /assets/:id/edit | pages/AssetForm.jsx | Validated demo updates and status rules | Unavailable |
| Availability and Booking | /availability?asset=:id | pages/BookingPages.jsx | Date picker, typed time, rotary clock, slots, purpose, conflicts | Unavailable |
| My Bookings | /bookings | pages/BookingPages.jsx | Own demo requests; filters and search | Unavailable |
| Booking Details | /bookings/:id | pages/BookingPages.jsx | Owner/supervisor visibility; review/cancel rules | Unavailable |
| Booking Approvals | /approvals | pages/BookingPages.jsx | Supervisor approve/reject; conflict and resource checks | Unavailable |
| Report Maintenance Issue | /maintenance/report?asset=:id | pages/MaintenancePages.jsx | Validated issue; four severities; blocks demo availability | Unavailable |
| Maintenance Tickets | /maintenance | pages/MaintenancePages.jsx | Search and workflow-status filtering | Unavailable |
| Maintenance Ticket Details | /maintenance/:id | pages/MaintenancePages.jsx | Assignment, start, submit, verify/return, history | Unavailable |
| Technician Workspace | /tech | pages/MaintenancePages.jsx | Assigned demo repairs and detail navigation | Unavailable |
| My Profile | /profile | pages/AccountPages.jsx | Read-only identity and appearance guidance | Uses verified /me identity; profile mutation unavailable |
| Public QR Asset View | /public/assets/:id | pages/AccountPages.jsx; components/QRCode.jsx | Public-safe demo fields; generated QR and print action | Public endpoint unavailable |
| Location Management | /locations | pages/ManagementPages.jsx | Search, parent/child counts, edit/archive | Unavailable |
| Add Location | /locations/new | pages/ManagementPages.jsx | Administrator form, hierarchy validation | Unavailable |
| Edit Location | /locations/:id/edit | pages/ManagementPages.jsx | Rename propagates to assets; cycle prevention | Unavailable |
| Category Management | /categories | pages/ManagementPages.jsx | Search, asset counts, definitions, edit/archive | Unavailable |
| Add Category | /categories/new | pages/ManagementPages.jsx | Administrator creation, unique names | Unavailable |
| Edit Category | /categories/:id/edit | pages/ManagementPages.jsx | Rename propagates to assets | Unavailable |
| Custom Properties | /categories/:id/properties | pages/ManagementPages.jsx | Add text/number definitions, required flags, stable keys | Unavailable |
| People Management | /people | pages/ManagementPages.jsx | Search, roles/status, add/edit; no credentials created | Unavailable |
| Add Person | /people/new | pages/ManagementPages.jsx | Email/name/role/status validation | Unavailable |
| Edit Person | /people/:id/edit | pages/ManagementPages.jsx | Demo update; self-demotion and last-admin safeguards | Unavailable |
| Organization Settings | /organization | pages/ManagementPages.jsx | Manager read; administrator demo edit | Unavailable |
| UI State Showcase | /states | pages/AccountPages.jsx | Ten state previews; confirmation dialog | Demo-only; returns 404 in live |
| Permission Denied | /403 | components/States.jsx | Accessible permission explanation | Implemented |
| Not Found | /404 | components/States.jsx | Recovery link; also wildcard fallback | Implemented |
| Session Expired | /session-expired | components/States.jsx | Sign-in recovery; timer/401 redirect | Implemented; real expiry flow not end-to-end tested |

## Design system to preserve

`premium/premium-foundation.css` defines the main tokens. Light: ink #0a1c33, muted #46617f, cyan #0ea5e9, pink #ff2e93, card rgba(255,255,255,.82), solid card rgba(255,255,255,.95), navy buttons; semantic green #0a9d6e, amber #c27803, red #d4264e. Dark: ink #eaf6ff, muted #8fb0cf, cyan #2aa8e8, pink #ff3ec8, navy translucent cards, white buttons; semantic green #35e0a1, amber #ffc24a, red #ff6b8b. `--line` controls subtle boundaries.

Fonts: Bricolage Grotesque for headings and Instrument Sans for body, fetched from Google Fonts with system fallbacks. Font availability depends on network/cache; fonts are not bundled.

`AppLayout.css` controls the 244px glass sidebar, sticky header, shared panels, cards, metrics, ring, buttons and layout. Buttons typically use 12px radii; workspace cards 16px; dialog 26px. Panels retain translucent surfaces, cyan/pink gradients and soft navy shadows. Desktop main padding is 36px/38px; smaller screens use 25px/18px. `AssetDirectory.css`, `Login.css` and `Workflows.css` own feature styling. `styles/completion.css` adds management, dialogs, skeletons, responsive fixes and Calm overrides. Keep overrides after the base styles or use sufficient specificity.

`premium/PremiumWave.jsx` preserves the original shader: cyan-white-pink light palette and navy-blue-magenta dark palette. Half-viewport canvas resolution lowers GPU cost; resources and RAF are cleaned up. Hidden/reduced-motion states skip paints; Calm stops the animated loop. CSS gradients remain if WebGL is unavailable. Changing a system motion preference while the page is open may require reload to restart animation after initially loading in reduced-motion mode; no physical GPU performance benchmark was performed.

Login uses pointer-based 3D tilt and an accessible inert back face; tilt is skipped for touch/Calm/reduced motion. Cards, hero orbit, page blur/entry effects, health ring, rotary SVG clock and pressed states preserve the visual vocabulary. Auto theme follows local day/night (06:00–18:00), not operating-system color preference. Theme and Calm persist under `uc-mode` and `uc-calm`.

Responsive rules include 1600px desktop spacing; 1190px panel/metric collapse; 860px mobile drawer/navigation; 700/600/550px detail refinements. SVG icons come from `components/UiIcon.jsx`; favicon/public icon assets and original source assets are retained.

## Business rules / state boundaries

Demo approvals require Supervisor. Pending bookings do not block slots; approved conflicts do. Approval rechecks operational status. Owners can cancel upcoming pending requests; supervisors can cancel upcoming approved bookings. New bookings include absolute startsAt/endsAt and timezone alongside display date/time. Local conflict checks are demonstration logic only.

Demo managers/admins manage assets and assign repairs. The assigned demo technician starts/submits repair notes; supervisors verify or return with a reason. Open reports block simulated assets. Verification restores maintenance-blocked availability only after all tickets are verified, preserving retired assets. Management definitions are administrator-writable and manager-readable; locations reject cycles and referenced records cannot be archived.

Demo role preview is not account impersonation. The named technician and requester are predefined demo personas; people edits do not create authentication sessions. Persistent demo records are intentionally separate from the live bearer, which is never persisted.

## UI states

| State | Actual usage | Source |
|---|---|---|
| Empty / no search results | Directories, bookings, tickets, properties; live assets | PremiumUI EmptyState and page filters |
| Loading | Lazy route modules, demo provider; live asset loads; login submit | States Loading, useRequest, Login |
| Error | Forms, transport failures, render boundary | ErrorNotice / inline workflow errors / ErrorBoundary |
| Offline | Browser online/offline event banner in private shell; request failures | Connectivity, apiClient |
| Slow network | Real live asset loads after 4 seconds | useRequest + Loading |
| Permission denied | Role-gated routes, action validation, API403 | Feature / StatusPage / ApiError |
| Session expired | Timer and authenticated401 remove session and redirect | AuthProvider / Protected |
| Form validation | Native required/length/type plus domain rules; inline errors | FormFields, validation, demo provider |
| Success | Demo notices after mutations; navigation after login/me | Demo provider, AuthProvider |

`/states` deliberately simulates all ten states and a dialog in demo mode. It is not proof of every network failure scenario end-to-end. Offline banner is advisory, not an offline sync engine. All unavailable live features show an honest capability notice.

## Source inventory

Flat tree below lists actual delivered files; source paths are relative to frontend. Documentation created later in this packaging step is also listed in README.

```text
.gitignore
API_INTEGRATION_MATRIX.md
BACKEND_REQUIREMENTS_FOR_TEAM.md
FEATURE_COMPLETION_CHECKLIST.md
README.md
VSCODE_INSTALLATION_GUIDE.md
eslint.config.js
index.html
package-lock.json
package.json
public/favicon.svg
public/icons.svg
src/AppLayout.css
src/AppLayout.jsx
src/app/Protected.jsx
src/app/PublicRoute.jsx
src/app/Routes.jsx
src/app/config.js
src/app/navigation.js
src/assets/hero.png
src/assets/react.svg
src/assets/vite.svg
src/components/FormFields.jsx
src/components/PremiumUI.jsx
src/components/QRCode.jsx
src/components/States.jsx
src/components/UiIcon.jsx
src/contexts/AuthContext.js
src/contexts/AuthProvider.jsx
src/contexts/WorkspaceProvider.jsx
src/demo/DemoWorkspaceProvider.jsx
src/demo/WorkspaceState.js
src/demo/sampleData.js
src/hooks/useRequest.js
src/index.css
src/main.jsx
src/pages/AccountPages.jsx
src/pages/AssetDetails.jsx
src/pages/AssetDirectory.css
src/pages/AssetDirectory.jsx
src/pages/AssetForm.jsx
src/pages/BookingPages.jsx
src/pages/Dashboard.jsx
src/pages/LivePages.jsx
src/pages/Login.css
src/pages/Login.jsx
src/pages/MaintenancePages.jsx
src/pages/ManagementPages.jsx
src/pages/Workflows.css
src/premium/PremiumShell.jsx
src/premium/PremiumWave.css
src/premium/PremiumWave.jsx
src/premium/premium-foundation.css
src/services/apiClient.js
src/services/assetsApi.js
src/services/authApi.js
src/services/capabilities.js
src/styles/completion.css
src/utils/format.js
src/utils/validation.js
tests/contracts.test.js
tests/workflows.test.js
vite.config.js
```

## Next-agent warnings

Do not wire live pages to demo mutations. Do not interpret a role selector as backend authorization. Verify current mounted backend routes before replacing gates. Do not ship a demo build as a real service. Do not copy bearer tokens or private credentials into fixtures, environment variables exposed through Vite, logs or URLs. Keep stable IDs, category/location relationships and design tokens. Preserve the original upload and review newer local work before replacement. The detailed integration sequence and test gaps are in the companion documents.
