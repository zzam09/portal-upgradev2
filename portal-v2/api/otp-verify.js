import { createClient } from '@supabase/supabase-js';

function getAdmin() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
    );
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { email, code } = req.body || {};
    if (!email || !code) return res.status(400).json({ error: 'email and code are required' });

    const supabase = getAdmin();

    try {
        // 1. Look up the token
        const { data: token, error: tokenErr } = await supabase
            .from('otp_tokens')
            .select('id, code, expires_at')
            .eq('email', email.toLowerCase())
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        if (tokenErr?.code === 'PGRST116' || !token) {
            return res.status(401).json({ error: 'Invalid or expired code. Please request a new one.' });
        }
        if (tokenErr) throw tokenErr;

        // 2. Check expiry
        if (new Date(token.expires_at) < new Date()) {
            await supabase.from('otp_tokens').delete().eq('id', token.id);
            return res.status(401).json({ error: 'Code has expired. Please request a new one.' });
        }

        // 3. Check code match
        if (token.code !== String(code).trim()) {
            return res.status(401).json({ error: 'Incorrect code. Please try again.' });
        }

        // 4. Delete used token (one-time use)
        await supabase.from('otp_tokens').delete().eq('id', token.id);

        // 5. Generate a magic link — this gives us a hashed_token the client uses
        //    to call supabase.auth.verifyOtp({ token_hash, type: 'email' })
        //    which creates a real persistent session on the client side
        const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
            type: 'magiclink',
            email: email.toLowerCase(),
        });
        if (linkErr) throw linkErr;

        return res.status(200).json({
            ok: true,
            token_hash: linkData.properties.hashed_token,
            email: email.toLowerCase(),
        });

    } catch (err) {
        console.error('[api/otp/verify]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
