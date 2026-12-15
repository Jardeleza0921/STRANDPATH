import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircleIcon,
  AwardIcon,
  BellIcon,
  CheckCheckIcon,
  ChevronDownIcon,
  ClipboardListIcon,
  GraduationCapIcon,
  InboxIcon,
  LifeBuoyIcon,
  LogOutIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  SparklesIcon,
  UserIcon,
  XIcon
} from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import type { NotificationItem } from '../../types/api';
import { Avatar } from '../ui/Avatar';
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

export type TopbarLink = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

/**
 * Compact desktop topbar for the signed-in areas. It shows where the reader
 * is, opens the real notification list (`GET /notifications`) and marks it
 * read (`POST /notifications/read`), links to support, and holds the profile
 * menu. Below `lg` each shell keeps its own mobile header instead.
 */
export function PortalTopbar({
  scope,
  title,
  helpHref,
  helpLabel,
  name,
  subtitle,
  avatarData = null,
  profileHref,
  profileLabel = 'My profile',
  profileIcon: ProfileIcon = UserIcon,
  links,
  onSignOut
}: {
  scope: string;
  title: string;
  helpHref: string;
  helpLabel: string;
  name: string;
  subtitle: string;
  avatarData?: string | null;
  profileHref: string;
  profileLabel?: string;
  profileIcon?: React.ComponentType<{ className?: string }>;
  links: TopbarLink[];
  onSignOut: () => void;
}) {
  const { pathname } = useLocation();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [announcementId, setAnnouncementId] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(8);
  const clusterRef = useRef<HTMLDivElement | null>(null);

  const unread = items.filter((item) => !item.readAt).length;

  // Load once, so the badge is correct before the panel is ever opened.
  useEffect(() => {
    let live = true;
    api
      .get<{ notifications: NotificationItem[] }>('/notifications')
      .then((result) => {
        if (live) setItems(result.notifications);
      })
      .catch(() => {
        if (live) setFailed(true);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [pathname]);

  // One Escape key and one outside click close whichever menu is open.
  useEffect(() => {
    if (!bellOpen && !profileOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (clusterRef.current && !clusterRef.current.contains(event.target as Node)) {
        setBellOpen(false);
        setProfileOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBellOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [bellOpen, profileOpen]);

  useEffect(() => {
    setBellOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read');
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
    } catch {
      setFailed(true);
    }
  };

  // Opening a notice marks that one record read; the unread count drops at once.
  // An announcement opens in a full detail dialog right here, without leaving
  // the page. The server checks the audience again for that announcement id.
  const openNotification = async (item: NotificationItem) => {
    setBellOpen(false);
    const targetAnnouncement = item.kind === 'announcement' ? announcementIdFromHref(item.href) : null;
    if (targetAnnouncement) setAnnouncementId(targetAnnouncement);
    if (item.readAt) return;
    setItems((current) =>
      current.map((row) => (row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row))
    );
    try {
      await api.post(`/notifications/${item.id}/read`);
    } catch {
      setFailed(true);
    }
  };

  const dismissNotification = async (id: number) => {
    const previous = items;
    setItems((current) => current.filter((row) => row.id !== id));
    try {
      await api.post(`/notifications/${id}/dismiss`);
    } catch {
      setItems(previous);
      setFailed(true);
    }
  };

  const allNotificationsHref = pathname.startsWith('/admin') ? '/admin/notifications' : '/app/notifications';

  const panelClass =
    'absolute right-0 top-[calc(100%+10px)] overflow-hidden rounded-xl border border-line bg-surface shadow-pop sp-menu-in';

  return (
    <>
    <div className="sticky top-0 z-30 hidden items-center justify-between gap-4 border-b border-line/80 bg-canvas/85 px-6 py-3 backdrop-blur-xl lg:flex lg:px-8">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] text-faint">
          <span>{scope}</span>
          <span aria-hidden>/</span>
          <span className="truncate">{title}</span>
        </nav>
        <p className="mt-0.5 truncate text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</p>
      </div>

      <div ref={clusterRef} className="flex shrink-0 items-center gap-1.5">
        <Link
          to={helpHref}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[12.5px] font-medium text-muted transition-colors hover:bg-brand-soft hover:text-brand-dark"
        >
          <LifeBuoyIcon className="h-4 w-4" aria-hidden />
          {helpLabel}
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setBellOpen((current) => !current);
              setProfileOpen(false);
              setVisibleCount(8);
            }}
            aria-expanded={bellOpen}
            aria-controls="topbar-notifications"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-brand/40 hover:text-brand-dark"
          >
            <BellIcon className="h-[17px] w-[17px]" aria-hidden />
            {unread > 0 && (
              <span
                aria-hidden
                className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-white"
              >
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>

          {bellOpen && (
            <div id="topbar-notifications" className={`${panelClass} w-[340px]`}>
              <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">Notifications</p>
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11.5px] font-medium text-brand-dark hover:bg-brand-soft"
                  >
                    <CheckCheckIcon className="h-3.5 w-3.5" aria-hidden />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-[320px] overflow-y-auto">
                {loading && (
                  <div className="space-y-2 p-3" role="status" aria-label="Loading notifications">
                    <div className="sp-skeleton h-3.5 w-2/3" />
                    <div className="sp-skeleton h-3 w-full" />
                    <div className="sp-skeleton mt-4 h-3.5 w-1/2" />
                    <div className="sp-skeleton h-3 w-5/6" />
                  </div>
                )}

                {!loading && failed && (
                  <div className="flex items-start gap-2 px-3.5 py-4 text-[12.5px] text-danger">
                    <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <p>Notifications could not load. Try again later.</p>
                  </div>
                )}

                {!loading && !failed && items.length === 0 && (
                  <div className="flex flex-col items-center px-4 py-8 text-center">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface2/60 text-faint">
                      <InboxIcon className="h-4 w-4" aria-hidden />
                    </span>
                    <p className="mt-2.5 text-[13px] font-medium text-ink">You are all caught up</p>
                    <p className="mt-1 text-[11.5px] text-muted">Updates about your activities and progress appear here.</p>
                  </div>
                )}

                {!loading && !failed && items.length > 0 && (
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
                            <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-relaxed text-muted">
                              {item.body}
                            </span>
                            <span className="mt-1 block text-[10.5px] text-faint">
                              {formatDate(item.createdAt, true)}
                            </span>
                          </span>
                        </>
                      );
                      return (
                        <li
                          key={item.id}
                          className={`flex items-start gap-2 px-2 py-1.5 ${
                            item.readAt ? 'bg-surface' : 'bg-brand-soft/50'
                          }`}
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
                            onClick={() => void dismissNotification(item.id)}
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
                {!loading && !failed && items.length > visibleCount && (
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
                to={allNotificationsHref}
                onClick={() => setBellOpen(false)}
                className="block border-t border-line px-3.5 py-2.5 text-[11.5px] font-medium text-brand-dark hover:bg-brand-soft"
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>

        <span aria-hidden className="mx-1 h-6 w-px bg-line" />

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((current) => !current);
              setBellOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-controls="topbar-profile"
            className="flex items-center gap-2.5 rounded-full border border-transparent py-1 pl-1 pr-2.5 text-left transition-colors hover:border-line hover:bg-surface"
          >
            <Avatar name={name} src={avatarData} size="sm" />
            <span className="hidden min-w-0 xl:block">
              <span className="block max-w-[140px] truncate text-[12.5px] font-medium leading-tight text-ink">{name}</span>
              <span className="block max-w-[140px] truncate text-[10.5px] leading-tight text-faint">{subtitle}</span>
            </span>
            <ChevronDownIcon
              className={`h-3.5 w-3.5 shrink-0 text-faint transition-transform duration-150 ${profileOpen ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>

          {profileOpen && (
            <div id="topbar-profile" className={`${panelClass} w-[236px] p-1.5`}>
              <div className="px-2.5 py-2">
                <p className="truncate text-[13px] font-semibold text-ink">{name}</p>
                <p className="truncate text-[11px] text-faint">{subtitle}</p>
              </div>
              <div className="my-1 h-px bg-line" />
              <Link
                to={profileHref}
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] text-ink transition-colors hover:bg-surface2/70"
              >
                <ProfileIcon className="h-4 w-4 text-faint" aria-hidden />
                {profileLabel}
              </Link>
              {links.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] text-ink transition-colors hover:bg-surface2/70"
                >
                  <Icon className="h-4 w-4 text-faint" aria-hidden />
                  {label}
                </Link>
              ))}
              <div className="my-1 h-px bg-line" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onSignOut();
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] text-ink transition-colors hover:bg-surface2/70"
              >
                <LogOutIcon className="h-4 w-4 text-faint" aria-hidden />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    <AnnouncementModal announcementId={announcementId} onClose={() => setAnnouncementId(null)} />
    </>
  );
}
