# Backend requirements for the UniCore team

This is a frontend delivery. Backend files, Prisma migrations, database state, branches and remotes were not changed.

## Recommended integration order

1. Confirm the target backend commit. Compare its mounted routes and payloads with API_INTEGRATION_MATRIX.md; do not infer availability from unused controller factories or the unmerged backend-db branch.
2. Run database-backed login → me → logout/revocation tests using team-managed accounts. Verify active user/organization rules, invalid/expired/revoked tokens, all five roles, and the exact `/me` envelope.
3. Fix bearer middleware on the mounted asset route. Replace placeholder listing with organization-scoped persistence; agree pagination/filter metadata and empty/error responses.
4. Implement category and location reads, hierarchy and custom definitions; then asset read/create/update with manager/admin authorization and organization boundaries.
5. Implement booking list/detail/create/availability and transitions. Enforce conflicts transactionally on the server and protect other users' purposes/details.
6. Implement issue reporting and ticket workflow with technician assignment, repair notes, verification and resource availability consequences.
7. Implement management writes and profile updates with administrator rules, audit events, reference integrity and prevention of self-lockout / last-admin loss.
8. Add public QR lookup with a deliberately restricted response. Never reuse a full authenticated asset/user/ticket response publicly.
9. Replace capability gates and demo calls one feature at a time, adding integration tests for success, validation, unauthorized, forbidden, conflict, empty, and server error. Preserve all premium CSS and interaction components.

## Contracts to agree before implementation

| Area | Required backend guarantees |
|---|---|
| Asset | Stable ID, code, name, status, categoryId, locationId, description, typed custom values, organization ownership; duplicate-code conflict |
| Category | Stable IDs, additive typed field definitions, required flags, safe stable keys; migrations for field changes |
| Location | Stable parentId hierarchy, cycle prevention, dependency-aware archive |
| Booking | Absolute startsAt/endsAt ISO timestamps, timezone policy, requester, resource, purpose, state, review note, authoritative server time |
| Conflict | Atomic exclusion of overlapping approved reservations; approval rechecks resource status and conflicts; pending requests do not reserve slots |
| Cancellation | Confirm desired policy: owner pending requests; supervisor approved bookings; no past changes without separate administrative policy |
| Maintenance | Immutable ticket IDs, severity, reporter, assignee, state, notes, timestamped history and authorized transition rules |
| Resource status | Open repair effects, multiple active issues, preservation of retired status, and handling already-approved reservations |
| People | Provisioning/invitation contract, role/status changes, unique email and no last-admin lockout |
| Organization | Single-organization membership as currently modeled; tenant isolation across all queries |
| Public view | Allowlisted fields, rate limits and QR URL lifetime; no private bookings, identity or notes |
| Errors | Stable `{error:{code,message}}`; agree field-error shape and 409 conflict responses |
| Concurrency | Versioning or optimistic concurrency, idempotency for mutations, transactions and auditability |

The frontend stores local date/time plus absolute timestamps for new demo bookings. Demo intervals are interpreted in the browser timezone. Production must explicitly agree the organization's timezone and DST policy; do not send relative demo-day offsets.

At the pinned main commit, Prisma contains Organization, User and RevokedToken. Asset, Booking, Maintenance, Location and Category entities must not be assumed present. Schema design and migrations belong to the backend/database owners.

Production deployment also needs HTTPS, API routing/CORS, SPA history fallback to index.html, cache strategy, rate limiting, secrets management and end-to-end testing. No production deployment was performed.
