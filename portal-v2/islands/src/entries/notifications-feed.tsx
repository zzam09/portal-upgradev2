import React from 'react';
import { createRoot } from 'react-dom/client';
import { NotificationsFeed } from '../components/NotificationsFeed';

const mountEl = document.getElementById('notifications-feed-root');
if (mountEl) {
  const memberId = mountEl.dataset.memberId || '';
  createRoot(mountEl).render(<NotificationsFeed memberId={memberId} />);
}
