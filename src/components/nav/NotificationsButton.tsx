import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BellIcon } from 'lucide-react';
import { api } from '../../lib/api';
import type { NotificationItem } from '../../types/api';

/**
 * Compact bell for the mobile headers, where the desktop topbar is hidden. It
 * links to the full notification page and shows the count of unread records.
 * The count is re-read when the route changes and once a minute, so it stays
 * correct without a websocket.
 */
export function NotificationsButton({ to, className = '' }: { to: string; className?: string }) {
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let live = true;
    const read = () => {
      api
        .get<{ notifications: NotificationItem[] }>('/notifications')
        .then((result) => {
          if (live) setUnread(result.notifications.filter((item) => !item.readAt).length);
        })
        .catch(() => undefined);
    };
    read();
    const timer = window.setInterval(read, 60000);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [pathname]);

  return (
    <Link
      to={to}
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-panel-ink ${className}`}
    >
      <BellIcon className="h-4 w-4" aria-hidden />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-white"
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  );
}
