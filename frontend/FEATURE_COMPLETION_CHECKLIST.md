# UniCore feature completion checklist

Delivery: 16 November 2026. **31 explicit screen routes**: all 16 core screens plus 15 supporting screens. `/` redirects to the dashboard; wildcard routes show 404. A route being implemented does not imply its backend exists.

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

## Shared functionality

- Genuine React pages: no iframe, static prototype dependency or prototype navigation links.
- Preserved WebGL wave, cyan/pink/lavender glass identity, light/dark/auto appearance, login tilt/flip, animated dashboard visuals, stacked cards, CSS transitions.
- Calm Mode and system reduced-motion styling; CSS background fallback when WebGL is unavailable.
- Shared demo assets/bookings/tickets/management data persisted under `unicore-complete-demo-v2`. Reset restores fixtures, never server records.
- Command palette: Ctrl/Cmd+K, search pages and resources; native dialog focus containment and Escape support.
- Responsive sidebar/drawer and mobile bottom navigation; drawer keyboard focus handling.
- Central request transport, session guard, bearer injection, current-user validation, cancellation, slow/loading/error rendering and retry.
- Real QR matrix generation via qrcode-generator; printed localhost QR URLs only work on the machine serving that origin. Demo-added IDs exist only in that browser's demo storage.

## Deliberate limits / follow-up

- Live asset details, writes, bookings, maintenance, management and public lookup are gated as unavailable. No guessed endpoint is called.
- Profile is read-only; no fake password changes, invitation emails or account creation.
- Demo repair assignment uses the predefined technician. People-directory edits do not create login identities or change the role-preview persona.
- Demo is single-browser local state, not concurrent multi-user software. Another tab may overwrite stored demo changes; there is no offline synchronization queue.
- Category property definitions are additive; existing definitions are retained to preserve asset values.
- Dashboard activity text is explicitly sample activity. Metrics are derived from workspace records; they are not live analytics.
- The date picker is the browser-native calendar paired with the custom rotary clock and availability grid.
- No claim of pixel-perfect parity, exhaustive accessibility certification, physical-device coverage, performance benchmark or production readiness.
