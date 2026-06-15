# Email System Upgrade Plan
### SpaceX Member Portal — Custom OTP Emails via Resend

## Status: ✅ COMPLETE

---

## What Was Built

| Feature | Status |
|---------|--------|
| 6-digit OTP codes (no magic links) | ✅ Done |
| Emails from `noreply@spacexhqvip.com` | ✅ Done |
| Branded HTML email template | ✅ Done |
| Resend integration | ✅ Done |
| `otp_tokens` table in Supabase | ✅ Done |
| Server-side code verification | ✅ Done |

---

## How It Works

```
User enters email → POST /api/otp/send
  ├─ Checks member exists in DB
  ├─ Generates 6-digit code
  ├─ Stores code + 10 min expiry in otp_tokens table
  └─ Sends branded HTML email via Resend from noreply@spacexhqvip.com

User enters 6-digit code → POST /api/otp/verify
  ├─ Checks code matches + not expired
  ├─ Deletes used token (one-time use)
  ├─ Calls supabase.auth.admin.generateLink() → gets token_hash
  └─ Returns token_hash to client

Client calls supabase.auth.verifyOtp({ token_hash, type: 'email' })
  └─ Creates real Supabase session → redirect to /pages/user.html
```

## Files Changed

| File | Change |
|------|--------|
| `portal-v2/api/otp-send.js` | NEW — code generation + Resend email |
| `portal-v2/api/otp-verify.js` | NEW — code verification + session bootstrap |
| `portal-v2/js/auth.js` | Updated sendOTP / verifyOTP to use new endpoints |
| `portal-v2/server.js` | Added POST /api/otp/send and POST /api/otp/verify routes |
| `portal-v2/setup-otp-table.sql` | SQL used to create otp_tokens table |
