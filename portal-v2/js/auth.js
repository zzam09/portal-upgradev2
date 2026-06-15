import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
    'https://aibptakbrksycxyyypjq.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFpYnB0YWticmtzeWN4eXl5cGpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0Njc3NzQsImV4cCI6MjA5NzA0Mzc3NH0.lHewjII4HgIzFU_F9go4z8AK2yfnNkT8k4CJ-oGuT0o',
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);

supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
        localStorage.removeItem('session_email');
        window.location.replace('/pages/login.html');
    }
});

export async function clearSession() {
    localStorage.removeItem('session_email');
    for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key.startsWith('sb-')) localStorage.removeItem(key);
    }
    try {
        await supabase.auth.signOut();
    } catch (err) {
        console.error('Supabase sign out error:', err);
    }
}

export function saveSession(email) {
    localStorage.setItem('session_email', email);
}

export function getSession() {
    return localStorage.getItem('session_email');
}

export async function isLoggedIn() {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session) {
        saveSession(sessionData.session.user.email);
        return true;
    }
    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user) {
        saveSession(userData.user.email);
        return true;
    }
    return false;
}

export async function sendOTP(email) {
    const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Failed to send code');
}

export async function verifyOTP(email, code) {
    // Step 1: verify the 6-digit code server-side
    const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
    });
    const body = await res.json();
    if (!res.ok) return { success: false, error: body.error || 'Verification failed' };

    // Step 2: exchange the token_hash for a real Supabase session
    const { data, error } = await supabase.auth.verifyOtp({
        token_hash: body.token_hash,
        type: 'email',
    });
    if (error) return { success: false, error: error.message };

    saveSession(data.user.email);

    // Step 3: link auth user to member record (non-fatal)
    try {
        await fetch('/api/auth/link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ authUserId: data.user.id, email: data.user.email })
        });
    } catch (linkErr) {
        console.warn('[auth] auth-link call failed (non-fatal):', linkErr);
    }

    return { success: true };
}
