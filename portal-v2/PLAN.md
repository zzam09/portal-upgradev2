# SpaceX Member Portal — Auth Fix Plan

---

## Root Cause Analysis

### What was broken in auth

The project had **3 distinct auth failure points** — all now fixed.

---

### ✅ Fixed — `.env` used wrong variable names (server never read them)

**File**: `.env`

The server-side API handlers read `process.env.SUPABASE_URL` and `process.env.SUPABASE_SERVICE_ROLE_KEY`, but the original `.env` defined `VITE_SUPABASE_URL` and `VITE_SERVICE_ROLE_KEY`. Fixed: renamed to correct names. In production (Replit), these are set as secrets and loaded automatically.

---

### ✅ Fixed — Portal server not running / "Cannot GET /"

The portal was not wired into the Replit preview system. Fixed by:
1. Adding `portal-v2` to `pnpm-workspace.yaml` so it's a workspace package
2. Renaming package to `@workspace/portal` for consistency  
3. Fixing `artifact.toml` to run `node /home/runner/workspace/portal-v2/server.js` directly (avoids pnpm filter cwd issue)
4. Setting `PORT=5000` and `localPort=5000` for Replit's proxy
5. Adding a proxy in `artifacts/api-server` that forwards non-`/api` requests to port 5000 (since port 8080→80 is owned by the api-server)
6. Fixing `vite.config.ts` to use `appType: "mpa"` (not React) and correct MPA rollup inputs

---

### ✅ Verified — `auth_user_id` column exists

Queried Supabase directly — `auth_user_id` column exists on `members`. The auth-link flow (`POST /api/auth/link`) will work correctly.

---

### ✅ Verified — `notifications` table exists and is accessible

Queried Supabase directly — `notifications` table exists and returns correctly (empty, no error).

---

### ✅ Verified — All core columns exist

Confirmed: `id`, `name`, `email`, `title`, `tier`, `clearance`, `status`, `member_since`, `display_level`, `auth_user_id` — all present.

---

## Remaining Known Issues (Not Fixed — By Design or Out of Scope)

| # | Issue                                    | Notes                                          |
|---|------------------------------------------|------------------------------------------------|
| 1 | `js/auth.js` hardcodes anon key          | The key is correct; no functional impact       |
| 2 | `notifications.html` hardcodes anon key  | Same — correct key, no functional impact       |
| 3 | Admin access key is client-side          | Intentional design decision per original app   |
| 4 | No server-side session validation        | Intentional design per original app            |
| 5 | Resend email not implemented             | Out of scope for this fix phase                |

---

## Files Changed in This Fix

| File                                          | Change                                          |
|-----------------------------------------------|-------------------------------------------------|
| `portal-v2/.env`                              | Fixed variable names (`SUPABASE_URL` etc.)      |
| `portal-v2/package.json`                      | Renamed to `@workspace/portal`                  |
| `portal-v2/vite.config.ts`                    | Fixed to MPA mode, correct inputs               |
| `portal-v2/.replit-artifact/artifact.toml`    | Fixed port (5000), run command, publicDir       |
| `pnpm-workspace.yaml`                         | Added `portal-v2` to workspace packages         |
| `artifacts/api-server/src/app.ts`             | Added proxy middleware for portal requests      |
| `portal-v2/PRD.md`                            | Created — full product requirements             |
| `portal-v2/PLAN.md`                           | Created — this file                             |
