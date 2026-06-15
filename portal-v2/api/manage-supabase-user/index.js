import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action, email, name, tier } = req.body;

  if (!action || !email) {
    return res.status(400).json({ error: 'Action and Email are required' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[Supabase Admin] Configuration missing');
    return res.status(500).json({ error: 'Supabase configuration missing' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  console.log(`[Supabase Admin] Action: ${action} for ${email}`);

  try {
    if (action === 'add') {
      const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) throw listError;

      const existingUser = users.find(u => u.email === email);
      if (existingUser) {
        return res.status(200).json({ message: 'User already exists', user: existingUser });
      }

      const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        data: { full_name: name, tier },
        redirectTo: process.env.SITE_URL || undefined
      });
      if (inviteError) throw inviteError;

      return res.status(200).json({ message: 'User invited successfully', data: inviteData });

    } else if (action === 'delete') {
      const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) throw listError;

      const targetUser = users.find(u => u.email === email);
      if (!targetUser) {
        return res.status(200).json({ message: 'User not found in Auth' });
      }

      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(targetUser.id);
      if (deleteError) throw deleteError;

      return res.status(200).json({ message: 'User deleted successfully' });

    } else if (action === 'update') {
      const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) throw listError;
      const target = users.find(u => u.email === email);
      if (target) {
        await supabaseAdmin.auth.admin.updateUserById(target.id, {
          user_metadata: { full_name: name, tier }
        });
      }
      return res.status(200).json({ message: 'User updated' });

    } else {
      return res.status(400).json({ error: 'Invalid action' });
    }
  } catch (error) {
    console.error(`[Supabase Admin] Error during ${action}:`, error);
    return res.status(500).json({ error: error.message });
  }
}
