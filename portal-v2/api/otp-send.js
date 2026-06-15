import { createClient } from '@supabase/supabase-js';

const LOGO_URL = 'https://upload.wikimedia.org/wikipedia/commons/2/2e/SpaceX_logo_black.svg';
const FROM_EMAIL = 'noreply@spacexhqvip.com';
const OTP_TTL_MINUTES = 10;

function getAdmin() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
    );
}

function generateCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
}

function buildEmailHTML(code) {
    const digits = code.split('');
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>SpaceX HQ — Verification Code</title>
</head>
<body style="margin:0;padding:0;background:#050505;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#050505;min-height:100vh;">
  <tr>
    <td align="center" style="padding:48px 20px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:#0a0a0a;border:1px solid rgba(255,255,255,0.07);border-bottom:none;border-radius:20px 20px 0 0;padding:28px 36px;text-align:left;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <img src="${LOGO_URL}" alt="SpaceX" width="90" height="auto"
                    style="display:block;filter:brightness(0) invert(1);height:14px;width:auto;" />
                </td>
                <td align="right">
                  <span style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.35);border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:3px 9px;">
                    MEMBER PORTAL
                  </span>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background:#0f0f0f;border-left:1px solid rgba(255,255,255,0.07);border-right:1px solid rgba(255,255,255,0.07);padding:40px 36px;">
            <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,255,0.35);">
              ACCESS VERIFICATION
            </p>
            <h1 style="margin:0 0 24px 0;font-size:22px;font-weight:700;color:#f5f5f5;letter-spacing:-0.02em;line-height:1.3;">
              Your Verification Code
            </h1>
            <p style="margin:0 0 32px 0;font-size:14px;color:rgba(255,255,255,0.55);line-height:1.6;">
              Use the code below to sign in to the SpaceX HQ Member Portal.
              Do not share this code with anyone.
            </p>

            <!-- OTP digits -->
            <table cellpadding="0" cellspacing="0" style="margin:0 auto 32px auto;">
              <tr>
                ${digits.map(d => `
                <td style="padding:0 5px;">
                  <div style="
                    width:52px;height:64px;
                    background:#141414;
                    border:1px solid rgba(197,160,89,0.35);
                    border-radius:12px;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    font-size:28px;
                    font-weight:700;
                    font-family:'Courier New',Courier,monospace;
                    color:#c5a059;
                    text-align:center;
                    line-height:64px;
                  ">${d}</div>
                </td>`).join('')}
              </tr>
            </table>

            <!-- Validity notice -->
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#141414;border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px 18px;">
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding-right:10px;">
                        <div style="width:6px;height:6px;border-radius:50%;background:#10b981;"></div>
                      </td>
                      <td>
                        <span style="font-size:12px;color:rgba(255,255,255,0.45);">
                          Valid for <strong style="color:rgba(255,255,255,0.7);">${OTP_TTL_MINUTES} minutes</strong> &nbsp;·&nbsp; Single use only
                        </span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#0a0a0a;border:1px solid rgba(255,255,255,0.07);border-top:none;border-radius:0 0 20px 20px;padding:20px 36px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.2);line-height:1.5;">
                    SpaceX HQ &mdash; Restricted Access<br>
                    If you didn&rsquo;t request this code, ignore this email.
                  </p>
                </td>
                <td align="right">
                  <img src="${LOGO_URL}" alt="SpaceX" width="60" height="auto"
                    style="display:block;filter:brightness(0) invert(1);opacity:0.2;height:10px;width:auto;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'email is required' });

    const supabase = getAdmin();

    try {
        // 1. Verify member exists
        const { data: member, error: memberErr } = await supabase
            .from('members')
            .select('id, email, status')
            .eq('email', email.toLowerCase())
            .single();

        if (memberErr?.code === 'PGRST116' || !member) {
            return res.status(403).json({ error: "You don't have membership access. Please contact your administrator." });
        }
        if (memberErr) throw memberErr;

        // 2. Delete any existing tokens for this email
        await supabase.from('otp_tokens').delete().eq('email', email.toLowerCase());

        // 3. Generate code and store it
        const code = generateCode();
        const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

        const { error: insertErr } = await supabase.from('otp_tokens').insert([{
            email: email.toLowerCase(),
            code,
            expires_at: expiresAt,
        }]);
        if (insertErr) throw insertErr;

        // 4. Send email via Resend
        const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: FROM_EMAIL,
                to: [email.toLowerCase()],
                subject: `${code} — Your SpaceX HQ Verification Code`,
                html: buildEmailHTML(code),
            }),
        });

        if (!emailRes.ok) {
            const errBody = await emailRes.text();
            console.error('[otp-send] Resend error:', emailRes.status, errBody);
            throw new Error(`Email delivery failed: ${errBody}`);
        }

        return res.status(200).json({ ok: true });

    } catch (err) {
        console.error('[api/otp/send]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
