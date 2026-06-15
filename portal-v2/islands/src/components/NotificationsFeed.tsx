import React from 'react';
import { useNotifications } from '../hooks/useNotifications';

interface Props {
  memberId: string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function NotificationsFeed({ memberId }: Props) {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications(memberId);

  if (loading) {
    return (
      <p style={{ textAlign: 'center', color: 'var(--muted)', padding: '40px 20px' }}>
        Loading...
      </p>
    );
  }

  if (notifications.length === 0) {
    return (
      <p style={{ textAlign: 'center', color: 'var(--muted)', padding: '60px 20px', fontSize: '14px' }}>
        No notifications yet. You're all caught up.
      </p>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{
          fontSize: '11px',
          fontWeight: 700,
          color: 'var(--muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
        }}>
          Recent
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllRead()}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '10px',
              color: 'var(--muted)',
              fontSize: '12px',
              fontWeight: 600,
              padding: '8px 16px',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Mark all as read
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {notifications.map(n => (
          <div
            key={n.id}
            onClick={() => { if (!n.read) markRead(n.id); }}
            style={{
              background: n.read ? 'var(--surface)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${n.read ? 'var(--border)' : 'var(--border-bright)'}`,
              borderRadius: '20px',
              padding: '20px',
              display: 'flex',
              gap: '16px',
              alignItems: 'flex-start',
              cursor: n.read ? 'default' : 'pointer',
              transition: 'border-color 0.2s',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--text)',
                marginBottom: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                {!n.read && (
                  <span style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#c5a059',
                    flexShrink: 0,
                    display: 'inline-block',
                  }} />
                )}
                {n.title}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--muted)', lineHeight: 1.5, marginBottom: '8px' }}>
                {n.message}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--muted)', opacity: 0.6, fontFamily: 'JetBrains Mono, monospace' }}>
                {timeAgo(n.created_at)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
