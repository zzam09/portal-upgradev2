import { createClient } from '@supabase/supabase-js';

function getAdmin() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
    );
}

const VALID_TYPES = ['upgrade', 'badge', 'event', 'profit', 'system'];

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const supabase = getAdmin();

    try {
        if (req.method === 'GET') {
            const { member_id, limit = 50 } = req.query;
            let query = supabase
                .from('notifications')
                .select('*, members(name, email)')
                .order('created_at', { ascending: false })
                .limit(Number(limit));
            if (member_id) query = query.eq('member_id', member_id);
            const { data, error } = await query;
            if (error) throw error;
            return res.status(200).json({ notifications: data });
        }

        if (req.method === 'POST') {
            const { recipient, type = 'system', title, message } = req.body || {};
            if (!title || !message) {
                return res.status(400).json({ error: 'title and message are required' });
            }
            if (!VALID_TYPES.includes(type)) {
                return res.status(400).json({ error: `type must be one of: ${VALID_TYPES.join(', ')}` });
            }

            let memberIds = [];

            if (!recipient || recipient === 'all') {
                const { data, error } = await supabase.from('members').select('id').eq('status', 'ACTIVE');
                if (error) throw error;
                memberIds = data.map(m => m.id);
            } else if (recipient === 'Explorer' || recipient === 'Pioneer' || recipient === 'Vanguard') {
                const { data, error } = await supabase
                    .from('members').select('id').eq('tier', recipient).eq('status', 'ACTIVE');
                if (error) throw error;
                memberIds = data.map(m => m.id);
            } else {
                memberIds = [recipient];
            }

            if (!memberIds.length) {
                return res.status(200).json({ sent: 0, message: 'No matching members found' });
            }

            const rows = memberIds.map(member_id => ({ member_id, type, title, message, read: false }));
            const { data, error } = await supabase.from('notifications').insert(rows).select();
            if (error) throw error;

            return res.status(201).json({ sent: data.length, notifications: data });
        }

        if (req.method === 'DELETE') {
            const { id } = req.query;
            if (!id) return res.status(400).json({ error: 'id query param is required' });
            const { error } = await supabase.from('notifications').delete().eq('id', id);
            if (error) throw error;
            return res.status(200).json({ ok: true });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (err) {
        console.error('[api/notifications]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
