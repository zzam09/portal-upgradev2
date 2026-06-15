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
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { authUserId, email } = req.body || {};
    if (!authUserId || !email) {
        return res.status(400).json({ error: 'authUserId and email are required' });
    }

    const supabase = getAdmin();

    try {
        const { data: member, error: fetchErr } = await supabase
            .from('members')
            .select('id, auth_user_id')
            .eq('email', email.toLowerCase())
            .single();

        if (fetchErr?.code === 'PGRST116') {
            return res.status(404).json({ error: 'No member record found for this email' });
        }
        if (fetchErr) throw fetchErr;

        if (member.auth_user_id) {
            return res.status(200).json({ linked: false, reason: 'already_linked' });
        }

        const { error: updateErr } = await supabase
            .from('members')
            .update({ auth_user_id: authUserId })
            .eq('id', member.id);

        if (updateErr) throw updateErr;

        console.log(`[auth-link] Linked auth user ${authUserId} → member ${member.id}`);
        return res.status(200).json({ linked: true });
    } catch (err) {
        console.error('[api/auth-link]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
