import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ── API: GET /api/member ──────────────────────────────────────────────────────
app.get('/api/member', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/member.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/member error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: /api/members (all methods) ──────────────────────────────────────────
app.all('/api/members', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/members.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/members error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: PATCH /api/notifications ─────────────────────────────────────────────
app.patch('/api/notifications', async (req, res) => {
    const { id, member_id } = req.query;
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
        if (id) {
            const r = await fetch(
                `${supabaseUrl}/rest/v1/notifications?id=eq.${id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'apikey': serviceRoleKey,
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=minimal',
                    },
                    body: JSON.stringify({ read: true }),
                }
            );
            if (!r.ok) return res.status(r.status).json({ error: 'Failed to update notification' });
            return res.status(200).json({ ok: true });
        }
        if (member_id) {
            const r = await fetch(
                `${supabaseUrl}/rest/v1/notifications?member_id=eq.${member_id}&read=eq.false`,
                {
                    method: 'PATCH',
                    headers: {
                        'apikey': serviceRoleKey,
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=minimal',
                    },
                    body: JSON.stringify({ read: true }),
                }
            );
            if (!r.ok) return res.status(r.status).json({ error: 'Failed to update notifications' });
            return res.status(200).json({ ok: true });
        }
        return res.status(400).json({ error: 'id or member_id query param required' });
    } catch (err) {
        console.error('/api/notifications PATCH error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: /api/notifications (all methods) ─────────────────────────────────────
app.all('/api/notifications', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/notifications.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/notifications error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: POST /api/otp/send ───────────────────────────────────────────────────
app.post('/api/otp/send', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/otp-send.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/otp/send error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: POST /api/otp/verify ─────────────────────────────────────────────────
app.post('/api/otp/verify', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/otp-verify.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/otp/verify error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: POST /api/auth/link ──────────────────────────────────────────────────
app.post('/api/auth/link', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/auth-link.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/auth/link error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: /api/upgrade-requests (all methods) ──────────────────────────────────
app.all('/api/upgrade-requests', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/upgrade-requests.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/upgrade-requests error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── API: POST /api/manage-supabase-user ───────────────────────────────────────
app.post('/api/manage-supabase-user', async (req, res) => {
    try {
        const { default: handler } = await import(`${__dirname}/api/manage-supabase-user/index.js`);
        return handler(req, res);
    } catch (err) {
        console.error('/api/manage-supabase-user error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── Static / Vite ─────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
        const reqPath = req.path.endsWith('.html') ? req.path : req.path + '.html';
        const filePath = path.join(__dirname, 'dist', reqPath);
        if (fs.existsSync(filePath)) {
            return res.sendFile(filePath);
        }
        res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
} else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
        configFile: path.join(__dirname, 'vite.config.ts'),
        server: { middlewareMode: true },
        appType: 'mpa',
    });
    app.use(vite.middlewares);
}

app.listen(Number(port), '0.0.0.0', () => {
    console.log(`[Portal] Server running on http://0.0.0.0:${port}`);
});