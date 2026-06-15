let users = {};
let searchQuery = '';
let pollInterval = null;

async function manageSupabaseUser(action, email, name = '', tier = '') {
    if (!email) return;
    try {
        const response = await fetch('/api/manage-supabase-user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, email, name, tier })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Auth sync failed');
        console.log(`[Auth Sync] ${action} for ${email}:`, data.message);
    } catch (err) {
        console.error(`[Auth Sync] Error during ${action}:`, err);
    }
}

function tierBadge(tier) {
    const colors = { 'Explorer': 'var(--pending)', 'Pioneer': '#60a5fa', 'Vanguard': 'var(--gold)' };
    const c = colors[tier] || 'var(--muted)';
    return `<span class="tier-badge" style="color:${c};">${tier}</span>`;
}

function statusBadge(status) {
    if (status === 'ACTIVE') {
        return `<span class="status-badge status-active"><span class="status-dot" style="background:var(--success);"></span>ACTIVE</span>`;
    }
    return `<span class="status-badge status-pending"><span class="status-dot" style="background:var(--pending);"></span>PENDING</span>`;
}

function updateStats() {
    const entries = Object.values(users);
    document.getElementById('stat-total').textContent = entries.length;
    document.getElementById('stat-active').textContent = entries.filter(u => u.status === 'ACTIVE').length;
    document.getElementById('stat-pending').textContent = entries.filter(u => u.status === 'PENDING').length;
    document.getElementById('stat-vanguard').textContent = entries.filter(u => u.tier === 'Vanguard').length;
}

function renderTable() {
    const tbody = document.getElementById('user-tbody');
    let entries = Object.entries(users).map(([id, data]) => ({ ...data, id }));

    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        entries = entries.filter(u =>
            u.name.toLowerCase().includes(q) ||
            (u.email && u.email.toLowerCase().includes(q)) ||
            (u.role && u.role.toLowerCase().includes(q)) ||
            u.id.toLowerCase().includes(q)
        );
    }

    if (entries.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:48px;color:var(--muted);font-size:13px;">${searchQuery ? 'No members match your search.' : 'No members found. Add your first member above.'}</td></tr>`;
        document.getElementById('member-count').textContent = '0 members';
        updateStats();
        return;
    }

    tbody.innerHTML = entries.map(u => {
        const emailDisplay = u.email
            ? `<span title="${u.email}" style="display:inline-block;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom;">${u.email}</span>`
            : `<span style="color:var(--muted);opacity:0.4;">—</span>`;
        const displayId = u.id.length > 8 ? u.id.substring(0, 8) + '…' : u.id;
        return `<tr style="border-bottom:1px solid var(--border);">
            <td style="padding:16px 20px;font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--muted);opacity:0.8;" title="${u.id}">#${displayId}</td>
            <td style="padding:16px 20px;"><div style="font-size:14px;font-weight:600;color:var(--text);margin-bottom:2px;">${u.name}</div><div style="font-size:11px;color:var(--muted);">${u.role}</div></td>
            <td style="padding:16px 20px;">${tierBadge(u.tier)}</td>
            <td style="padding:16px 20px;font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--muted);">${u.clearance}</td>
            <td style="padding:16px 20px;">${statusBadge(u.status)}</td>
            <td style="padding:16px 20px;font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--muted);max-width:180px;">${emailDisplay}</td>
            <td style="padding:16px 20px;font-size:12px;color:var(--muted);">${u.joined}</td>
            <td style="padding:16px 20px;"><div style="display:flex;gap:8px;">
                <button class="row-btn row-btn-edit" data-action="edit" data-id="${u.id}">EDIT</button>
                <button class="row-btn row-btn-delete" data-action="delete" data-id="${u.id}">DELETE</button>
            </div></td>
        </tr>`;
    }).join('');

    document.getElementById('member-count').textContent = `${entries.length} member${entries.length !== 1 ? 's' : ''}`;
    updateStats();
    if (window.lucide) lucide.createIcons();
}

function showLoading() {
    document.getElementById('user-tbody').innerHTML = `<tr><td colspan="8" style="text-align:center;padding:48px;color:var(--muted);font-size:13px;">Loading members…</td></tr>`;
    document.getElementById('member-count').textContent = '…';
}

function showFetchError(msg) {
    document.getElementById('user-tbody').innerHTML = `<tr><td colspan="8" style="text-align:center;padding:48px;"><div style="color:var(--danger);font-size:13px;font-weight:600;margin-bottom:8px;">Error</div><div style="color:var(--muted);font-size:12px;">${msg}</div></td></tr>`;
    document.getElementById('member-count').textContent = 'error';
}

async function loadUsers() {
    showLoading();
    try {
        const res = await fetch('/api/members');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        users = {};
        (data.members || []).forEach(m => { users[m.id] = m; });
        renderTable();
    } catch (err) {
        console.error('loadUsers error:', err);
        showFetchError('Could not load member list. Check your connection.');
    }
}

function startPolling() {
    pollInterval = setInterval(loadUsers, 15000);
}

function openAddModal() {
    document.getElementById('modal-title').textContent = 'Add Member';
    document.getElementById('modal-id').value = '';
    document.getElementById('modal-name').value = '';
    document.getElementById('modal-role').value = '';
    document.getElementById('modal-email').value = '';
    document.getElementById('modal-tier').value = 'Explorer';
    document.getElementById('modal-clearance').value = 'INTERNAL';
    document.getElementById('modal-status').value = 'PENDING';
    document.getElementById('modal-joined').value = '';
    document.getElementById('modal-avatar-url').value = '';
    document.getElementById('modal-error').style.display = 'none';
    document.getElementById('modal-email-required').style.display = '';
    document.getElementById('user-modal').style.display = 'flex';
    document.getElementById('modal-name').focus();
}

function openEditModal(id) {
    const u = users[id];
    if (!u) return;
    document.getElementById('modal-title').textContent = 'Edit Member';
    document.getElementById('modal-id').value = u.id;
    document.getElementById('modal-name').value = u.name;
    document.getElementById('modal-role').value = u.role;
    document.getElementById('modal-email').value = u.email || '';
    document.getElementById('modal-tier').value = u.tier;
    document.getElementById('modal-clearance').value = u.clearance;
    document.getElementById('modal-status').value = u.status;
    document.getElementById('modal-joined').value = u.joined;
    document.getElementById('modal-avatar-url').value = u.avatarUrl || u.avatar_url || '';
    document.getElementById('modal-error').style.display = 'none';
    document.getElementById('modal-email-required').style.display = 'none';
    document.getElementById('user-modal').style.display = 'flex';
    document.getElementById('modal-name').focus();
}

function closeModal() {
    document.getElementById('user-modal').style.display = 'none';
}

async function saveUser() {
    const id            = document.getElementById('modal-id').value;
    const name          = document.getElementById('modal-name').value.trim();
    const role          = document.getElementById('modal-role').value.trim();
    const email         = document.getElementById('modal-email').value.trim().toLowerCase();
    const tier          = document.getElementById('modal-tier').value;
    const clearance     = document.getElementById('modal-clearance').value.trim();
    const status        = document.getElementById('modal-status').value;
    const joined        = document.getElementById('modal-joined').value.trim();
    const avatarUrl     = document.getElementById('modal-avatar-url').value.trim();
    const errEl         = document.getElementById('modal-error');
    const saveBtn       = document.getElementById('btn-modal-save');
    const isNew         = !id;

    if (!name || !role || !clearance) {
        errEl.textContent = 'Name, role, and clearance are required.';
        errEl.style.display = 'block';
        return;
    }
    if (isNew && !email) {
        errEl.textContent = 'Email address is required for new members.';
        errEl.style.display = 'block';
        return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errEl.textContent = 'Please enter a valid email address.';
        errEl.style.display = 'block';
        return;
    }

    saveBtn.disabled    = true;
    saveBtn.textContent = 'Saving…';
    errEl.style.display = 'none';

    const payload = { name, role, email, tier, clearance, status, joined, avatarUrl };

    try {
        let res;
        if (isNew) {
            res = await fetch('/api/members', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } else {
            res = await fetch('/api/members', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, ...payload })
            });
        }
        const data = await res.json();
        if (!res.ok) {
            errEl.textContent   = data.error || 'Failed to save.';
            errEl.style.display = 'block';
            return;
        }
        if (email) manageSupabaseUser(isNew ? 'add' : 'update', email, name, tier);
        closeModal();
        await loadUsers();
    } catch (err) {
        console.error('saveUser error:', err);
        errEl.textContent   = 'Network error. Check your connection.';
        errEl.style.display = 'block';
    } finally {
        saveBtn.disabled    = false;
        saveBtn.textContent = 'Save Member';
    }
}

function confirmDelete(id) {
    const u = users[id];
    if (!u) return;
    document.getElementById('confirm-name').textContent = u.name;
    document.getElementById('confirm-id').value = id;
    document.getElementById('confirm-modal').style.display = 'flex';
}

function closeConfirm() {
    document.getElementById('confirm-modal').style.display = 'none';
}

async function deleteUser() {
    const id           = document.getElementById('confirm-id').value;
    const delBtn       = document.getElementById('btn-confirm-delete');
    const emailToDelete = users[id]?.email;
    delBtn.disabled    = true;
    delBtn.textContent = 'Removing…';
    try {
        const res = await fetch(`/api/members?id=${id}`, { method: 'DELETE' });
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Delete failed');
        }
        if (emailToDelete) manageSupabaseUser('delete', emailToDelete);
        closeConfirm();
        await loadUsers();
    } catch (err) {
        console.error('deleteUser error:', err);
        delBtn.disabled    = false;
        delBtn.textContent = 'Remove';
        alert('Failed to delete member. ' + err.message);
    }
}

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function loadUpgradeRequests() {
    try {
        const res = await fetch('/api/upgrade-requests');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        renderUpgradeRequests(data.requests || []);
    } catch (err) {
        console.error('loadUpgradeRequests error:', err);
        const tbody = document.getElementById('upgrade-tbody');
        if (tbody) tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--muted);font-size:13px;">Could not load upgrade requests.</td></tr>`;
    }
}

function renderUpgradeRequests(requests) {
    const tbody = document.getElementById('upgrade-tbody');
    const countEl = document.getElementById('upgrade-request-count');
    if (!tbody) return;

    const pending = requests.filter(r => r.status === 'pending');
    if (countEl) countEl.textContent = pending.length ? `${pending.length} pending` : 'none pending';

    if (!requests.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--muted);font-size:13px;">No upgrade requests yet.</td></tr>`;
        return;
    }

    const tierColors = { 'Explorer': 'var(--pending)', 'Pioneer': '#60a5fa', 'Vanguard': 'var(--gold)' };

    tbody.innerHTML = requests.map(r => {
        const statusColor = r.status === 'pending' ? 'var(--pending)' : r.status === 'approved' ? 'var(--success)' : 'var(--danger)';
        const fromColor = tierColors[r.current_tier] || 'var(--muted)';
        const toColor   = tierColors[r.requested_tier] || 'var(--muted)';
        const actions = r.status === 'pending'
            ? `<button class="row-btn row-btn-edit" data-action="approve-upgrade" data-id="${r.id}">APPROVE</button>
               <button class="row-btn row-btn-delete" data-action="reject-upgrade" data-id="${r.id}">REJECT</button>`
            : `<span style="font-size:11px;color:var(--muted);">Resolved</span>`;
        return `<tr style="border-bottom:1px solid var(--border);">
            <td style="padding:14px 20px;font-size:13px;font-weight:600;color:var(--text);">${r.member_name || '—'}</td>
            <td style="padding:14px 20px;font-size:12px;color:var(--muted);max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.member_email || '—'}</td>
            <td style="padding:14px 20px;"><span style="color:${fromColor};font-size:12px;font-weight:600;">${r.current_tier || '—'}</span></td>
            <td style="padding:14px 20px;"><span style="color:${toColor};font-size:12px;font-weight:600;">${r.requested_tier || '—'}</span></td>
            <td style="padding:14px 20px;font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--muted);">${formatDate(r.created_at)}</td>
            <td style="padding:14px 20px;"><span style="font-size:11px;font-weight:700;text-transform:uppercase;color:${statusColor};">${r.status}</span></td>
            <td style="padding:14px 20px;"><div style="display:flex;gap:8px;">${actions}</div></td>
        </tr>`;
    }).join('');

    if (window.lucide) lucide.createIcons();
}

async function handleUpgradeAction(id, action) {
    try {
        const res = await fetch('/api/upgrade-requests', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, action }),
        });
        if (!res.ok) {
            const d = await res.json();
            alert(d.error || 'Action failed.');
            return;
        }
        await loadUpgradeRequests();
        if (action === 'approve') await loadUsers();
    } catch (err) {
        console.error('handleUpgradeAction error:', err);
        alert('Network error. Please try again.');
    }
}

document.addEventListener('DOMContentLoaded', function () {
    loadUsers();
    loadUpgradeRequests();
    startPolling();

    const searchInput = document.getElementById('member-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderTable();
        });
    }

    document.getElementById('btn-add-member').addEventListener('click', openAddModal);
    document.getElementById('btn-modal-cancel').addEventListener('click', closeModal);
    document.getElementById('btn-modal-save').addEventListener('click', saveUser);
    document.getElementById('btn-confirm-cancel').addEventListener('click', closeConfirm);
    document.getElementById('btn-confirm-delete').addEventListener('click', deleteUser);

    document.getElementById('user-tbody').addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const { action, id } = btn.dataset;
        if (action === 'edit')   openEditModal(id);
        if (action === 'delete') confirmDelete(id);
    });

    const upgradeTbody = document.getElementById('upgrade-tbody');
    if (upgradeTbody) {
        upgradeTbody.addEventListener('click', function (e) {
            const btn = e.target.closest('button[data-action]');
            if (!btn) return;
            const { action, id } = btn.dataset;
            if (action === 'approve-upgrade') handleUpgradeAction(id, 'approve');
            if (action === 'reject-upgrade')  handleUpgradeAction(id, 'reject');
        });
    }
    document.getElementById('user-modal').addEventListener('click', function (e) {
        if (e.target === this) closeModal();
    });
    document.getElementById('confirm-modal').addEventListener('click', function (e) {
        if (e.target === this) closeConfirm();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { closeModal(); closeConfirm(); }
    });
});
