const LOGO_URL = 'https://upload.wikimedia.org/wikipedia/commons/2/2e/SpaceX_logo_black.svg';
const FROM_EMAIL = 'noreply@spacexhqvip.com';

function buildNotificationEmail(name, title, message) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>SpaceX HQ — ${title}</title>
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
              ACCOUNT UPDATE
            </p>
            <h1 style="margin:0 0 24px 0;font-size:22px;font-weight:700;color:#f5f5f5;letter-spacing:-0.02em;line-height:1.3;">
              ${title}
            </h1>
            ${name ? `<p style="margin:0 0 16px 0;font-size:14px;color:rgba(255,255,255,0.55);line-height:1.6;">Hi <strong style="color:#f5f5f5;">${name}</strong>,</p>` : ''}
            <p style="margin:0 0 32px 0;font-size:14px;color:rgba(255,255,255,0.55);line-height:1.6;">
              ${message}
            </p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#141414;border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px 18px;">
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding-right:10px;">
                        <div style="width:6px;height:6px;border-radius:50%;background:#c5a059;"></div>
                      </td>
                      <td>
                        <span style="font-size:12px;color:rgba(255,255,255,0.45);">
                          SpaceX HQ Member Portal &nbsp;·&nbsp; Restricted Access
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
                    If you did not expect this update, contact your administrator.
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

export async function notifyMember(supabase, { memberId, memberEmail, memberName, type, title, message }) {
    try {
        await supabase.from('notifications').insert([{
            member_id: memberId,
            type: type || 'system',
            title,
            message,
            read: false,
        }]);
    } catch (err) {
        console.error('[notifyMember] db insert error:', err.message);
    }

    if (memberEmail) {
        try {
            const emailRes = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    from: FROM_EMAIL,
                    to: [memberEmail],
                    subject: `SpaceX HQ — ${title}`,
                    html: buildNotificationEmail(memberName, title, message),
                }),
            });
            if (!emailRes.ok) {
                const errText = await emailRes.text();
                console.error('[notifyMember] Resend error:', emailRes.status, errText);
            }
        } catch (err) {
            console.error('[notifyMember] email send error:', err.message);
        }
    }
}
