import { createClient } from '@supabase/supabase-js';

function getAdmin() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
    );
}

function toFrontend(row) {
    if (!row) return row;
    return {
        ...row,
        role:   row.title  || row.role || '',
        joined: row.member_since || '',
    };
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const { email, id } = req.query;
    if (!email && !id) return res.status(400).json({ error: 'email or id query param is required' });

    const supabase = getAdmin();

    try {
        let query = supabase.from('members').select('*');
        if (id)  query = query.eq('id', id);
        else     query = query.eq('email', email.toLowerCase());
        query = query.single();

        const { data, error } = await query;
        if (error?.code === 'PGRST116') return res.status(404).json({ error: 'Member not found' });
        if (error) throw error;

        return res.status(200).json({ member: toFrontend(data) });
    } catch (err) {
        console.error('[api/member]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
