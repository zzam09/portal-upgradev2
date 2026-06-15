import React from 'react';
import { createRoot } from 'react-dom/client';
import { NotificationBadge } from '../components/NotificationBadge';

const mountEl = document.getElementById('notification-badge-root');
if (mountEl) {
  const memberId = mountEl.dataset.memberId || '';
  createRoot(mountEl).render(<NotificationBadge memberId={memberId} />);
}
