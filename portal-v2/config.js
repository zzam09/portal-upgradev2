// ── Supabase ──────────────────────────────────────────────────────────────────
export const SUPABASE_URL = process.env.SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ── Email ─────────────────────────────────────────────────────────────────────
export const RESEND_API_KEY = process.env.RESEND_API_KEY;
export const FROM_EMAIL = 'noreply@spacexhqvip.com';
export const OTP_TTL_MINUTES = 10;

// ── Admin ─────────────────────────────────────────────────────────────────────
export const ADMIN_ACCESS_KEY = process.env.ADMIN_ACCESS_KEY;

// ── App ───────────────────────────────────────────────────────────────────────
export const PORT = process.env.PORT || 3000;
export const SITE_URL = process.env.SITE_URL;
export const NODE_ENV = process.env.NODE_ENV || 'development';

// ── Branding ──────────────────────────────────────────────────────────────────
export const LOGO_URL = 'https://upload.wikimedia.org/wikipedia/commons/2/2e/SpaceX_logo_black.svg';

// ── Validation ────────────────────────────────────────────────────────────────
export function validateConfig() {
  const required = {
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_ANON_KEY,
    RESEND_API_KEY,
    ADMIN_ACCESS_KEY,
  };

  const missing = Object.entries(required)
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      `Please set these in your environment before starting the server.`
    );
  }
}
