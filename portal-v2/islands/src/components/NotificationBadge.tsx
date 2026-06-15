import React from 'react';
import { useNotifications } from '../hooks/useNotifications';

interface Props {
  memberId: string;
}

export function NotificationBadge({ memberId }: Props) {
  const { unreadCount } = useNotifications(memberId);

  if (unreadCount === 0) return null;

  return (
    <div style={{
      position: 'absolute',
      top: '-4px',
      right: '-4px',
      minWidth: '18px',
      height: '18px',
      borderRadius: '9px',
      background: '#c5a059',
      color: '#ffffff',
      fontSize: '10px',
      fontWeight: 700,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0 4px',
      lineHeight: 1,
      pointerEvents: 'none',
    }}>
      {unreadCount > 9 ? '9+' : unreadCount}
    </div>
  );
}
