import { useState, useEffect, useCallback } from 'react';

interface Notification {
  id: string;
  member_id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
}

interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export function useNotifications(memberId: string): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!memberId) {
      setLoading(false);
      return;
    }
    fetch(`/api/notifications?member_id=${encodeURIComponent(memberId)}`)
      .then(res => res.json())
      .then(data => {
        setNotifications(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [memberId]);

  const markRead = useCallback(async (id: string) => {
    await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, { method: 'PATCH' });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllRead = useCallback(async () => {
    await fetch(`/api/notifications?member_id=${encodeURIComponent(memberId)}`, { method: 'PATCH' });
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, [memberId]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return { notifications, unreadCount, loading, markRead, markAllRead };
}
