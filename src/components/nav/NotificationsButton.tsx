import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircleIcon,
  AwardIcon,
  BellIcon,
  CheckCheckIcon,
  ClipboardListIcon,
  GraduationCapIcon,
  InboxIcon,
  LifeBuoyIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  SparklesIcon,
  XIcon
} from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import type { NotificationItem } from '../../types/api';
import { AnnouncementModal, announcementIdFromHref } from './AnnouncementModal';

const KIND_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  announcement: MegaphoneIcon,
  assessment: ClipboardListIcon,
  program: SparklesIcon,
  evaluation: CheckCheckIcon,
  certificate: GraduationCapIcon,
  achievement: AwardIcon,
  ticket: LifeBuoyIcon,
  feedback: MessageSquareIcon,
  general: BellIcon
};

/**
 * Bell for the mobile headers. It opens the same notification list used by
 * the desktop topbar, so a phone user can read, mark and dismiss updates
 * without leaving the page. The full notification page stays available behind
 * "View all" and keeps working as before.
 */
export function NotificationsButton({ to, className = '' }: { to: string; className?: string }) {
  const { pathname } = useLocation();
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [announcementId, setAnnouncementId] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(8);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const load = () => {
    setFailed(false);
    api
      .get<{ notifications: NotificationItem[] }>('/notifications')
      .then((result) => setItems(result.notifications))
      .catch(() => {
        setItems((current) => current ?? []);
        setFailed(true);
      });
  };

  // Refresh on route change, when the panel opens, and once a minute.
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 60000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (open) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const unread = (items ?? []).filter((item) => !item.readAt).length;

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read');
      setItems((current) => (current ?? []).map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
    } catch {
      setFailed(true);
    }
  };

  const openNotification = async (item: NotificationItem) => {
    setOpen(false);
    const targetAnnouncement = item.kind === 'announcement' ? announcementIdFromHref(item.href) : null;
    if (targetAnnouncement) setAnnouncementId(targetAnnouncement);
    if (item.readAt) return;
    setItems((current) => (current ?? []).map((row) => (row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row)));
    try {
      await api.post(`/notifications/${item.id}/read`);
    } catch {
      setFailed(true);
    }
  };

  const dismiss = async (id: number) => {
    const previous = items;
    setItems((current) => (current ?? []).filter((row) => row.id !== id));
    try {
      await api.post(`/notifications/${id}/dismiss`);
    } catch {
      setItems(previous ?? []);
      setFailed(true);
    }
  };

  return (
    <>
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setVisibleCount(8);
        }}
        aria-expanded={open}
        aria-controls="mobile-notifications"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-panel-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${className}`}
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
      </button>

      {open && (
        <div
          id="mobile-notifications"
          className="sp-menu-in absolute right-0 top-[calc(100%+8px)] z-50 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-xl border border-line bg-surface text-ink shadow-pop"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11.5px] font-medium text-brand-dark hover:bg-brand-soft"
              >
                <CheckCheckIcon className="h-3.5 w-3.5" aria-hidden />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[60vh] overflow-y-auto">
            {!items && !failed && (
              <div className="space-y-2 p-3" role="status" aria-label="Loading notifications">
                <div className="sp-skeleton h-3.5 w-2/3" />
                <div className="sp-skeleton h-3 w-full" />
                <div className="sp-skeleton mt-4 h-3.5 w-1/2" />
              </div>
            )}

            {failed && (
              <div className="flex items-start gap-2 px-3.5 py-4 text-[12.5px] text-danger">
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <p>Notifications could not load. Try again later.</p>
              </div>
            )}

            {items && !failed && items.length === 0 && (
              <div className="flex flex-col items-center px-4 py-8 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface2/60 text-faint">
                  <InboxIcon className="h-4 w-4" aria-hidden />
                </span>
                <p className="mt-2.5 text-[13px] font-medium text-ink">You are all caught up</p>
                <p className="mt-1 text-[11.5px] text-muted">Updates about your activities and progress appear here.</p>
              </div>
            )}

            {items && !failed && items.length > 0 && (
              <ul className="divide-y divide-line/70">
                {items.slice(0, visibleCount).map((item) => {
                  const Icon = KIND_ICONS[item.kind ?? 'general'] ?? BellIcon;
                  const isAnnouncement = item.kind === 'announcement' && Boolean(announcementIdFromHref(item.href));
                  const content = (
                    <>
                      <span
                        aria-hidden
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          item.readAt ? 'bg-surface2 text-faint' : 'bg-brand text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12.5px] font-medium leading-snug text-ink">
                          {item.title}
                          {!item.readAt && <span className="sr-only"> (unread)</span>}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-relaxed text-muted">{item.body}</span>
                        <span className="mt-1 block text-[10.5px] text-faint">{formatDate(item.createdAt, true)}</span>
                      </span>
                    </>
                  );
                  return (
                    <li
                      key={item.id}
                      className={`flex items-start gap-2 px-2 py-1.5 ${item.readAt ? 'bg-surface' : 'bg-brand-soft/50'}`}
                    >
                      {item.href && !isAnnouncement ? (
                        <Link
                          to={item.href}
                          onClick={() => void openNotification(item)}
                          className="flex min-w-0 flex-1 gap-2 rounded-md px-1.5 py-1.5 hover:bg-surface2/60"
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void openNotification(item)}
                          className="flex min-w-0 flex-1 gap-2 rounded-md px-1.5 py-1.5 text-left hover:bg-surface2/60"
                        >
                          {content}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void dismiss(item.id)}
                        aria-label={`Dismiss ${item.title}`}
                        className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-faint hover:bg-surface2 hover:text-ink"
                      >
                        <XIcon className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {items && !failed && items.length > visibleCount && (
              <div className="border-t border-line px-3 py-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + 8)}
                  className="w-full rounded-md py-1 text-[11.5px] font-medium text-brand-dark hover:bg-brand-soft"
                >
                  Show older notifications
                </button>
              </div>
            )}
          </div>

          <Link
            to={to}
            onClick={() => setOpen(false)}
            className="block border-t border-line px-3.5 py-2.5 text-[11.5px] font-medium text-brand-dark hover:bg-brand-soft"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
    <AnnouncementModal announcementId={announcementId} onClose={() => setAnnouncementId(null)} />
    </>
  );
}
