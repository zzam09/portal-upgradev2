import { createClient } from '@supabase/supabase-js';
import { notifyMember } from './notify-member.js';

function getAdmin() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
    );
}

const DISPLAY_LEVEL = {
    Explorer: 'Level 1 Applicant',
    Pioneer:  'Level 2 Operator',
    Vanguard: 'Level 3 Vanguard',
};

function toFrontend(row) {
    if (!row) return row;
    return {
        ...row,
        role:   row.title  || row.role || '',
        joined: row.member_since || '',
    };
}

async function syncAuthUser(action, email, name = '', tier = '') {
    if (!email) return;
    const supabase = getAdmin();
    try {
        const { data: { users }, error } = await supabase.auth.admin.listUsers();
        if (error) throw error;
        const existing = users.find(u => u.email === email);
        if (action === 'add') {
            if (existing) return;
            await supabase.auth.admin.inviteUserByEmail(email, { data: { full_name: name, tier } });
        } else if (action === 'update' && existing) {
            await supabase.auth.admin.updateUserById(existing.id, { user_metadata: { full_name: name, tier } });
        } else if (action === 'delete' && existing) {
            await supabase.auth.admin.deleteUser(existing.id);
        }
    } catch (err) {
        console.error(`[members auth sync] ${action} ${email}:`, err.message);
    }
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const supabase = getAdmin();

    try {
        if (req.method === 'GET') {
            const { data, error } = await supabase
                .from('members')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return res.status(200).json({ members: data.map(toFrontend) });
        }

        if (req.method === 'POST') {
            const { name, email, role, tier = 'Explorer', clearance = 'INTERNAL', status = 'PENDING', joined, avatarUrl } = req.body;
            if (!name || !email || !role) {
                return res.status(400).json({ error: 'name, email, and role are required' });
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return res.status(400).json({ error: 'Invalid email address' });
            }

            const row = {
                name,
                email:         email.toLowerCase(),
                title:         role,
                tier,
                clearance,
                status,
                display_level: DISPLAY_LEVEL[tier] || 'Level 1 Applicant',
                avatar_url:    avatarUrl || null,
            };
            if (joined) row.member_since = joined;

            const { data, error } = await supabase.from('members').insert([row]).select().single();
            if (error?.code === '23505') return res.status(409).json({ error: 'A member with that email already exists' });
            if (error) throw error;
            syncAuthUser('add', data.email, data.name, data.tier);
            return res.status(201).json({ member: toFrontend(data) });
        }

        if (req.method === 'PUT') {
            const { id, name, role, email, tier, clearance, status, joined, avatarUrl } = req.body;
            if (!id) return res.status(400).json({ error: 'id is required' });

            const { data: current } = await supabase
                .from('members')
                .select('id, name, email, tier, status')
                .eq('id', id)
                .single();

            const updates = {};
            if (name !== undefined)     updates.name          = name;
            if (role !== undefined)     updates.title         = role;
            if (email !== undefined)    updates.email         = email.toLowerCase();
            if (tier !== undefined)     { updates.tier = tier; updates.display_level = DISPLAY_LEVEL[tier] || 'Level 1 Applicant'; }
            if (clearance !== undefined) updates.clearance    = clearance;
            if (status !== undefined)   updates.status        = status;
            if (joined !== undefined)   updates.member_since  = joined || null;
            if (avatarUrl !== undefined) updates.avatar_url   = avatarUrl || null;

            const { data, error } = await supabase.from('members').update(updates).eq('id', id).select().single();
            if (error?.code === 'PGRST116') return res.status(404).json({ error: 'Member not found' });
            if (error) throw error;
            if (email || name || tier) syncAuthUser('update', data.email, data.name, data.tier);

            if (current) {
                const memberEmail = data.email || current.email;
                const memberName  = data.name  || current.name;
                const memberId    = data.id;

                if (tier !== undefined && tier !== current.tier) {
                    notifyMember(supabase, {
                        memberId,
                        memberEmail,
                        memberName,
                        type: 'upgrade',
                        title: 'Membership Tier Updated',
                        message: `Your membership tier has been updated to <strong>${tier}</strong>. Your new benefits are now active — log in to your portal to see what's changed.`,
                    });
                }

                if (status !== undefined && status !== current.status) {
                    const isActive = status === 'ACTIVE';
                    notifyMember(supabase, {
                        memberId,
                        memberEmail,
                        memberName,
                        type: 'system',
                        title: isActive ? 'Account Activated' : 'Account Status Changed',
                        message: isActive
                            ? `Your SpaceX HQ account is now <strong>ACTIVE</strong>. Welcome aboard — your member portal is ready.`
                            : `Your account status has been updated to <strong>${status}</strong>. Contact your administrator if you have questions.`,
                    });
                }
            }

            return res.status(200).json({ member: toFrontend(data) });
        }

        if (req.method === 'DELETE') {
            const { id } = req.query;
            if (!id) return res.status(400).json({ error: 'id query param is required' });
            const { data: existing, error: fetchErr } = await supabase.from('members').select('email').eq('id', id).single();
            if (fetchErr?.code === 'PGRST116') return res.status(404).json({ error: 'Member not found' });
            if (fetchErr) throw fetchErr;
            const { error } = await supabase.from('members').delete().eq('id', id);
            if (error) throw error;
            syncAuthUser('delete', existing.email);
            return res.status(200).json({ ok: true });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (err) {
        console.error('[api/members]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
