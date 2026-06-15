# SpaceX Member Portal — Product Requirements Document (V2)

---

## 1. Product Vision

A secure, invite-only web portal for SpaceX members. Members authenticate with a passwordless email OTP, view their profile (tier, clearance, status), and receive internal notifications. Administrators manage the member roster and push targeted notifications through a protected dashboard.

---

## 2. User Types

| Role   | How They Access              | What They Can Do                                  |
|--------|------------------------------|---------------------------------------------------|
| Member | Email OTP → `/pages/user.html` | View own profile, read notifications, sign out  |
| Admin  | Hardcoded access key prompt → `/pages/hq-control-7x9k.html` | Full member CRUD, send notifications |

---

## 3. Tech Stack

| Layer      | Technology                                         |
|------------|----------------------------------------------------|
| Server     | Node.js + Express 4 (`server.js`)                  |
| Dev/Build  | Vite 5 (MPA mode, middleware in dev)               |
| Frontend   | Vanilla HTML + CSS + JS (ES modules via CDN/esm.sh)|
| Database   | Supabase PostgreSQL (accessed via `@supabase/supabase-js`) |
| Auth       | Supabase Auth — passwordless email OTP             |
| Emails     | Supabase built-in (invite) + Resend (planned)      |
| Hosting    | Replit (current), Vercel-compatible                |

---

## 4. Database Schema (Actual — As in Supabase)

### `members` table

| Column         | Type      | Notes                                    |
|----------------|-----------|------------------------------------------|
| `id`           | uuid/text | Primary key                              |
| `name`         | text      | Display name                             |
| `email`        | text      | Unique. Used for OTP lookup              |
| `title`        | text      | Role/job title (mapped to `role` in UI)  |
| `tier`         | text      | `Explorer` / `Pioneer` / `Vanguard`      |
| `clearance`    | text      | e.g. `INTERNAL`, `CLASSIFIED`            |
| `status`       | text      | `ACTIVE` / `PENDING`                     |
| `member_since` | text      | Join date string (mapped to `joined` in UI) |
| `avatar_url`   | text      | Optional profile photo URL               |
| `display_level`| text      | e.g. `Level 1 Applicant` (derived from tier) |
| `auth_user_id` | text      | ⚠️ May be missing — Supabase Auth user UUID |
| `created_at`   | timestamp | Auto                                     |

> **Column alias note**: The API layer maps `title` → `role` and `member_since` → `joined` via `toFrontend()`. Frontend always uses `role` and `joined`.

### `notifications` table

| Column      | Type      | Notes                                          |
|-------------|-----------|------------------------------------------------|
| `id`        | uuid      | Primary key                                    |
| `member_id` | text      | Foreign ref to `members.id`                    |
| `type`      | text      | `upgrade` / `badge` / `event` / `profit` / `system` |
| `title`     | text      | Notification headline                          |
| `message`   | text      | Body text                                      |
| `read`      | boolean   | Default `false`                                |
| `created_at`| timestamp | Auto                                           |

---

## 5. Pages & Routes

| URL                                  | Purpose                       | Access        |
|--------------------------------------|-------------------------------|---------------|
| `/`                                  | Vite root (redirects to login)| Public        |
| `/pages/login.html`                  | Email OTP authentication      | Public        |
| `/pages/user.html`                   | Member profile dashboard      | Authenticated |
| `/pages/notifications.html`          | Member notifications feed     | Authenticated |
| `/pages/hq-control-7x9k.html`        | Admin member management       | Admin key     |
| `/pages/admin-notifications.html`    | Admin notification sender     | Admin key     |

---

## 6. Authentication Flow

```
1. User visits /pages/login.html
2. Enters email → supabase.auth.signInWithOtp({ shouldCreateUser: false })
   └─ Only works if the user has already been invited by admin
   └─ Supabase sends 6-digit OTP via email
3. User enters 6-digit code → supabase.auth.verifyOtp({ type: 'email' })
4. On success → POST /api/auth/link (links Supabase auth UUID to members.id)
5. Redirect to /pages/user.html
6. user.html → GET /api/member?email=... → fetches member profile
```

**Auth guard**: Every protected page calls `isLoggedIn()` from `js/auth.js` on load. If no Supabase session → redirect to `/pages/login.html`.

**Admin guard**: `hq-control-7x9k.html` uses a client-side `prompt()` check for hardcoded key `Sx9k@Zm#4Qp`. Stored in `localStorage._ak`.

---

## 7. API Endpoints

| Method | Path                         | Purpose                                      |
|--------|------------------------------|----------------------------------------------|
| GET    | `/api/member`                | Fetch single member by `?email=` or `?id=`   |
| GET    | `/api/members`               | List all members (admin)                     |
| POST   | `/api/members`               | Create member + invite to Supabase Auth      |
| PUT    | `/api/members`               | Update member + sync Supabase Auth metadata  |
| DELETE | `/api/members?id=`           | Delete member + remove from Supabase Auth    |
| POST   | `/api/auth/link`             | Link Supabase auth user UUID → members.id    |
| POST   | `/api/manage-supabase-user`  | Supabase Auth sync (add/update/delete)       |
| GET    | `/api/notifications`         | Fetch notifications by `?member_id=`         |
| POST   | `/api/notifications`         | Send notification to member(s)               |
| DELETE | `/api/notifications?id=`     | Delete a notification                        |

---

## 8. Notification System

### Current Implementation
- **API route**: `POST /api/notifications` — admin sends to `all`, a tier name, or a specific `member_id`
- **Member view**: `notifications.html` directly queries Supabase REST API using anon key
- **Mark as read**: `PATCH` to Supabase REST API using anon key
- **Admin UI**: `admin-notifications.html` — form to compose and send notifications

### Planned (Edge Function)
- A Supabase Edge Function to send notifications triggered by DB events (e.g. tier upgrade, new member activation)

---

## 9. Environment Variables

| Variable                  | Where Used          | Required |
|---------------------------|---------------------|----------|
| `SUPABASE_URL`            | All API handlers    | ✅        |
| `SUPABASE_SERVICE_ROLE_KEY` | All API handlers  | ✅        |
| `SUPABASE_ANON_KEY`       | Frontend (client)   | ✅        |
| `PORT`                    | server.js           | ✅        |
| `NODE_ENV`                | server.js           | Optional |
| `SITE_URL`                | manage-supabase-user| Optional |
| `RESEND_API_KEY`          | (planned email)     | Optional |

---

## 10. Known Issues & Risks

| # | Issue                                   | Severity | Status      |
|---|-----------------------------------------|----------|-------------|
| 1 | `auth_user_id` column may be missing from `members` table | High | ⚠️ Unknown |
| 2 | `notifications` table may be missing or have no RLS policies | High | ⚠️ Unknown |
| 3 | `js/auth.js` hardcodes Supabase URL + anon key | Medium | 🔴 Bug |
| 4 | `notifications.html` hardcodes Supabase credentials | Medium | 🔴 Bug |
| 5 | `.env` uses `VITE_` prefix — server-side handlers won't read them | High | 🔴 Bug |
| 6 | Admin access key is hardcoded in client-side JS (security risk) | High | ⚠️ By design |
| 7 | `manage-supabase-user` and `members.js` both do Auth sync (duplicate) | Low | ℹ️ Redundant |
| 8 | No server-side session validation on any API route | High | ⚠️ By design |
| 9 | Resend email sending not implemented | Medium | 🔴 Missing |

---

## 11. Features Inventory

| Feature                          | Status         |
|----------------------------------|----------------|
| Email OTP Login                  | ✅ Complete     |
| Member Profile Dashboard         | ✅ Complete     |
| Light/Dark theme toggle          | ✅ Complete     |
| Admin Member CRUD                | ✅ Complete     |
| Supabase Auth invite on create   | ✅ Complete     |
| Supabase Auth delete on remove   | ✅ Complete     |
| Member notifications feed        | ✅ Complete     |
| Admin notification sender        | ✅ Complete     |
| Auth-to-member record linking    | ⚠️ Partial (depends on `auth_user_id` column) |
| Upgrade screen / tier selection  | ✅ Complete (UI only) |
| Email sending (Resend)           | 🔴 Not implemented |
| Supabase Edge Functions          | 🔴 Not implemented |
| Tracker script injection         | 🔴 Not in V2    |
| MailOps bulk email composer      | 🔴 Not in V2    |
