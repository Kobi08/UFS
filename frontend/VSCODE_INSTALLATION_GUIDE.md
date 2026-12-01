# Safe Windows / VS Code installation

The ZIP contains **one top-level `frontend/` directory**. Do not extract it inside an existing frontend folder (that would create `frontend/frontend`). No backend files are included.

## 1. Stage and run without touching your existing project

Use Node 22.12+ or a compatible newer version (delivery tested on Node 24.22.1). In PowerShell:

```powershell
$zipPath = "$HOME\Downloads\UNICORE_COMPLETE_REACT_FRONTEND.zip"
$stagePath = "C:\UFS\UniCore-review-$(Get-Date -Format yyyyMMdd-HHmmss)"
Expand-Archive -LiteralPath $zipPath -DestinationPath $stagePath
Set-Location "$stagePath\frontend"
node --version
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run dev:demo
```

Open the localhost URL printed by Vite, normally http://localhost:5173. Choose **Explore demo workspace**. No password is needed in this explicit demo configuration. Use the sidebar perspective selector to exercise supervisor, technician, manager and administrator workflows. Changes stay in browser storage; Reset demo records restores fixtures.

`npm.cmd` avoids the PowerShell npm.ps1 execution-policy issue without weakening the system policy.

## 2. Place the reviewed frontend in your repository

Stop Vite with Ctrl+C. Save editor files and stop any running frontend process. Preserve the old frontend before copying:

```powershell
Set-Location C:\UFS\UFS
git status --short
$backupPath = "C:\UFS\frontend-backup-$(Get-Date -Format yyyyMMdd-HHmmss)"
Move-Item -LiteralPath 'C:\UFS\UFS\frontend' -Destination $backupPath
Copy-Item -LiteralPath "$stagePath\frontend" -Destination 'C:\UFS\UFS\frontend' -Recurse
Set-Location C:\UFS\UFS\frontend
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
code .
```

This intentionally keeps the original directory as a backup instead of mixing old migration files into new routes. If you already changed newer frontend code after the uploaded ZIP, compare and reconcile it before replacing the folder. Do not overwrite newer work blindly. Keep real local environment files in the backup and transfer only reviewed settings; never copy secrets into VITE_ variables.

The commands do not merge, commit, push or modify `backend/`. `git status --short` is inspection only. The staging copy may include locally installed node_modules; `npm.cmd ci` rebuilds it against the lockfile.

## 3. Live integration mode

Start the backend separately using your teammates' existing instructions. Then:

```powershell
Set-Location C:\UFS\UFS\frontend
$env:VITE_APP_MODE = 'live'
npm.cmd run dev
```

Default `dev` and `build` modes are live. `/api` requests proxy to http://localhost:3000. The live login requires an existing valid team-managed account. The current backend must match the inspected auth contract. Expect unfinished features to display an unavailable notice; the asset route may return 401 until its backend middleware is repaired.

For an alternative API origin (not including /api/v1):

```powershell
$env:VITE_API_BASE_URL = 'http://localhost:3000'
npm.cmd run dev
```

Direct requests require backend CORS. Prefer the default relative URL and Vite proxy for local development. Variables are public frontend settings, not secrets. Clear overrides before returning to demo defaults:

```powershell
Remove-Item Env:VITE_APP_MODE -ErrorAction SilentlyContinue
Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue
npm.cmd run dev:demo
```

## 4. Builds

```powershell
npm.cmd run build        # live source build
npm.cmd run build:demo   # explicitly simulated demonstration build
npm.cmd run preview     # serves whichever build was generated last
```

Never deploy the demo build as a live service. A production static host must route frontend paths back to index.html and proxy/configure the API separately; the Vite development proxy is not a production server.

## Recovery

Stop the frontend, move the new frontend aside, and restore `$backupPath` to `C:\UFS\UFS\frontend`. No database rollback is needed because this delivery performs no database migration.
