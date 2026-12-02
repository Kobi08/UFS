# UniCore — QR asset identification (December 3 mid-evaluation)

## What was implemented (no Prisma migration)

- Existing Asset.qrToken (unique UUID) and original frontend qrcode-generator / QRCode.jsx are reused.
- An authenticated asset detail shows a QR label below the **unchanged** two-panel asset details page. Reuses original PageHeader / uc-panel / uc-action and theme variables. The label may be printed or its link copied.
- QR contains an HTTP(S) URL to /public/assets/:qrToken on the **frontend app origin**, not a JWT or API key.
- Public frontend route already exists outside Protected. In live mode it now calls a real anonymous, read-only GET /api/v1/public/assets/:qrToken using the same-origin /api proxy; demo mode still uses the existing original PublicAsset demo.
- Backend follows existing router → Zod validateParams → controller → service → Prisma asset repository. Returns only name, assetCode and operationalStatus. NO user info, organization IDs, UUID asset ID, qrToken in response body, descriptions, serial numbers, local photos or protected actions.
- Public response: Cache-Control no-store / nosniff; invalid token 400, unknown UUID token 404, success 200 { data: { name, assetCode, operationalStatus }}.
- After an authorized manager changes asset status, the same QR lookup reads the latest persisted status.
- **Scanning a QR code identifies an asset; it does not authenticate or authorize maintenance, editing or booking.** Those routes still require login.

## Windows 11 local phone demo

1. Save/uncommitted local changes before switching Git branches. From the repository root:
   git fetch origin
   git switch --track origin/feature/mid-eval-qr-identification-20261202
   (If already checked out: git switch feature/mid-eval-qr-identification-20261202; git pull --ff-only origin feature/mid-eval-qr-identification-20261202.)
2. Backend terminal:
   cd backend
   npm.cmd ci
   npx.cmd prisma generate
   npx.cmd prisma migrate status
   npm.cmd start
   There is NO new migration in this QR feature. The existing database must already support live assets.
3. Frontend terminal (repo-root/frontend):
   npm.cmd ci
   npm.cmd run dev -- --host 0.0.0.0
4. From Windows CMD, `ipconfig` and find your Wi-Fi IPv4 address, e.g. 192.168.1.8. The IP is only an example, not your actual address.
5. Ensure the laptop and phone are on the **same private Wi-Fi/hotspot network**. Allow Node/Vite through Windows Defender Firewall on Private network if the phone cannot connect. On the laptop, open the Vite app at http://YOUR_LAPTOP_IPV4:5173 (or the port Vite prints).
6. Log in as the synthetic Asset Manager, open any asset detail and scroll to “Scan to identify this resource”. The QR URL input defaults to the page's origin. If you opened the app on localhost, replace the input with http://YOUR_LAPTOP_IPV4:5173 — do not put your database URL or JWT there.
7. Use your phone's camera / built-in QR reader to scan the generated code. It should open a public UniCore page showing the asset name/code/status **without sign-in**. Vite proxies /api to the backend at localhost:3000 on the laptop; backend port 3000 does not need to be accessible from phone.
8. Change the asset's operational status on the laptop via the manager's live detail form, then refresh the phone scan page: the status should update. Try a second asset QR to show stable identifiers.
9. Press Print QR label to print one label per asset. Browser print CSS hides the navigation and other content. Only print a label after its URL points to an address the target device can reach.

### If scanning fails
- Phone opens "can't reach site": QR likely encodes localhost, or Vite only listens on loopback; check host, IPv4, Wi-Fi and Windows firewall. An Internet-hosted address is not needed.
- Public page renders but API fails: check the backend process, Vite /api proxy, and browser devtools network. Avoid VITE_API_BASE_URL=localhost for a phone-accessed site; public scans use the same-origin Vite proxy.
- QR resolves to 404: wrong token or asset no longer exists. Do not use the asset UUID in place of qrToken. Malformed tokens return 400.
- GET public endpoint is intentionally anonymous; never include Bearer headers in a QR URL.
- The printed LAN-only QR stops working when your laptop IP or network changes. Reprint labels after moving networks, or later use a stable authorized host.

## Verification and safety boundaries
- CI executes backend tests + isolated PostgreSQL migration and real QR HTTP lookups, frontend tests/lint and both live/demo builds.
- User's local Windows camera scan, network and print preview must still be verified; no automation can confirm their private LAN access.
- Do not merge the draft child PR to main without team review. No change to Prisma schema, asset photo storage, original Grid/Table/Stack UI, maintenance or booking modules.
