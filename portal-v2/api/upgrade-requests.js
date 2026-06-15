import { createClient } from '@supabase/supabase-js';
import { notifyMember } from './notify-member.js';

function getAdmin() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
    );
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const supabase = getAdmin();

    try {
        if (req.method === 'GET') {
            const { status } = req.query;
            let query = supabase
                .from('upgrade_requests')
                .select('*')
                .order('created_at', { ascending: false });
            if (status) query = query.eq('status', status);
            const { data, error } = await query;
            if (error) throw error;
            return res.status(200).json({ requests: data });
        }

        if (req.method === 'POST') {
            const { member_id, member_email, member_name, current_tier, requested_tier } = req.body || {};
            if (!member_id || !requested_tier) {
                return res.status(400).json({ error: 'member_id and requested_tier are required' });
            }

            const { data: existing } = await supabase
                .from('upgrade_requests')
                .select('id')
                .eq('member_id', member_id)
                .eq('status', 'pending')
                .single();

            if (existing) {
                return res.status(409).json({ error: 'You already have a pending upgrade request.' });
            }

            const { data, error } = await supabase
                .from('upgrade_requests')
                .insert([{ member_id, member_email, member_name, current_tier, requested_tier, status: 'pending' }])
                .select()
                .single();
            if (error) throw error;

            await notifyMember(supabase, {
                memberId: member_id,
                memberEmail: member_email,
                memberName: member_name,
                type: 'upgrade',
                title: 'Upgrade Request Received',
                message: `Your request to upgrade to the <strong>${requested_tier}</strong> tier has been received and is under review. Our team will process it within 24 hours.`,
            });

            return res.status(201).json({ ok: true, request: data });
        }

        if (req.method === 'PUT') {
            const { id, action } = req.body || {};
            if (!id || !['approve', 'reject'].includes(action)) {
                return res.status(400).json({ error: 'id and action (approve|reject) are required' });
            }

            const { data: reqRow, error: fetchErr } = await supabase
                .from('upgrade_requests')
                .select('*')
                .eq('id', id)
                .single();
            if (fetchErr?.code === 'PGRST116' || !reqRow) {
                return res.status(404).json({ error: 'Upgrade request not found' });
            }
            if (fetchErr) throw fetchErr;

            const newStatus = action === 'approve' ? 'approved' : 'rejected';
            const { error: updateErr } = await supabase
                .from('upgrade_requests')
                .update({ status: newStatus, updated_at: new Date().toISOString() })
                .eq('id', id);
            if (updateErr) throw updateErr;

            if (action === 'approve') {
                const DISPLAY_LEVEL = {
                    Explorer: 'Level 1 Applicant',
                    Pioneer: 'Level 2 Operator',
                    Vanguard: 'Level 3 Vanguard',
                };
                await supabase
                    .from('members')
                    .update({
                        tier: reqRow.requested_tier,
                        display_level: DISPLAY_LEVEL[reqRow.requested_tier] || reqRow.requested_tier,
                    })
                    .eq('id', reqRow.member_id);

                await notifyMember(supabase, {
                    memberId: reqRow.member_id,
                    memberEmail: reqRow.member_email,
                    memberName: reqRow.member_name,
                    type: 'upgrade',
                    title: 'Upgrade Approved',
                    message: `Congratulations! Your membership tier has been upgraded to <strong>${reqRow.requested_tier}</strong>. Your new benefits are now active.`,
                });
            } else {
                await notifyMember(supabase, {
                    memberId: reqRow.member_id,
                    memberEmail: reqRow.member_email,
                    memberName: reqRow.member_name,
                    type: 'system',
                    title: 'Upgrade Request Reviewed',
                    message: `Your upgrade request to <strong>${reqRow.requested_tier}</strong> has been reviewed. Please contact your administrator for more information.`,
                });
            }

            return res.status(200).json({ ok: true });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (err) {
        console.error('[api/upgrade-requests]', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
