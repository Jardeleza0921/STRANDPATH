import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AwardIcon,
  BellIcon,
  CheckCheckIcon,
  ClipboardListIcon,
  GraduationCapIcon,
  LifeBuoyIcon,
  InboxIcon,
  MessageSquareIcon,
  SparklesIcon,
  Trash2Icon,
  XIcon
} from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import type { NotificationItem } from '../../types/api';
import { Button } from '../../components/ui/Button';
import { Card, ErrorState, LoadingBlock, PageHeader } from '../../components/ui/Primitives';
import { AnnouncementModal, announcementIdFromHref } from '../../components/nav/AnnouncementModal';

const kindMeta: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  assessment: { label: 'Assessment', icon: ClipboardListIcon },
  program: { label: 'Programme', icon: SparklesIcon },
  evaluation: { label: 'Activity feedback', icon: CheckCheckIcon },
  certificate: { label: 'Certificate', icon: GraduationCapIcon },
  achievement: { label: 'Achievement', icon: AwardIcon },
  ticket: { label: 'Support', icon: LifeBuoyIcon },
  feedback: { label: 'Feedback', icon: MessageSquareIcon },
  announcement: { label: 'Announcement', icon: BellIcon },
  general: { label: 'Notice', icon: BellIcon }
};

/**
 * Full notification history for the signed-in account. The server returns only
 * rows for that account, and every action is scoped to the same rows, so one
 * account can never read or dismiss another account's notices.
 */
export function Notifications({ audience = 'student' }: { audience?: 'student' | 'admin' }) {
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [announcementId, setAnnouncementId] = useState<number | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .get<{ notifications: NotificationItem[] }>('/notifications')
      .then((result) => setItems(result.notifications))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  useEffect(load, [load]);

  const unread = useMemo(() => (items ?? []).filter((item) => !item.readAt).length, [items]);
  const visible = useMemo(
    () => (items ?? []).filter((item) => (filter === 'unread' ? !item.readAt : true)),
    [items, filter]
  );

  const runAction = async (fn: () => Promise<unknown>, optimistic: () => void) => {
    setBusy(true);
    setActionError(null);
    const previous = items;
    optimistic();
    try {
      await fn();
    } catch (err) {
      setItems(previous ?? null);
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const markAll = () =>
    runAction(
      () => api.post('/notifications/read'),
      () =>
        setItems((current) =>
          (current ?? []).map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() }))
        )
    );

  const markOne = (id: number) =>
    runAction(
      () => api.post(`/notifications/${id}/read`),
      () =>
        setItems((current) =>
          (current ?? []).map((item) => (item.id === id ? { ...item, readAt: item.readAt ?? new Date().toISOString() } : item))
        )
    );

  const dismiss = (id: number) =>
    runAction(
      () => api.post(`/notifications/${id}/dismiss`),
      () => setItems((current) => (current ?? []).filter((item) => item.id !== id))
    );

  const clearRead = () =>
    runAction(
      () => api.post('/notifications/dismiss-read'),
      () => setItems((current) => (current ?? []).filter((item) => !item.readAt))
    );

  if (error) {
    return (
      <div className="px-4 py-10 sm:px-8">
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }
  if (!items) return <LoadingBlock label="Loading your notifications…" />;

  return (
    <div className="mx-auto max-w-[860px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow={audience === 'admin' ? 'Administration' : 'Your account'}
        title="Notifications"
        description={
          audience === 'admin'
            ? 'Updates about support requests, feedback and activity management. Each notice is created by a real event.'
            : 'Every notice here was created by something you did or something that changed for you: an assessment, an activity check, a certificate or a support reply.'
        }
        actions={
          <>
            <Button onClick={markAll} size="sm" variant="secondary" disabled={busy || unread === 0}>
              <CheckCheckIcon className="h-4 w-4" aria-hidden />
              Mark all read
            </Button>
            <Button onClick={clearRead} size="sm" variant="ghost" disabled={busy || items.length === 0}>
              Clear read
            </Button>
          </>
        }
      />

      {actionError && (
        <p role="alert" className="mt-4 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[12.5px] text-danger">
          {actionError}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter notifications">
        {(['all', 'unread'] as const).map((key) => {
          const selected = filter === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setFilter(key)}
              className={[
                'rounded-full border px-4 py-1.5 text-[13px] font-medium transition-colors',
                selected ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-muted hover:border-ink/25 hover:text-ink'
              ].join(' ')}
            >
              {key === 'all' ? `All (${items.length})` : `Unread (${unread})`}
            </button>
          );
        })}
      </div>

      <Card className="mt-5 overflow-hidden">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface2/60 text-faint">
              <InboxIcon className="h-5 w-5" aria-hidden />
            </span>
            <p className="mt-3 text-[14px] font-semibold text-ink">
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
            <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted">
              {audience === 'admin'
                ? 'New support requests and feedback appear here when they arrive.'
                : 'Submit an assessment or an activity and the result appears here.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line/70">
            {visible.map((item) => {
              const meta = kindMeta[item.kind ?? 'general'] ?? kindMeta.general;
              const Icon = meta.icon;
              return (
                <li
                  key={item.id}
                  className={`flex gap-3 px-4 py-4 sm:px-5 ${item.readAt ? 'bg-surface' : 'bg-brand-soft/40'}`}
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      item.readAt ? 'bg-surface2 text-faint' : 'bg-brand text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-[13.5px] font-semibold leading-snug text-ink">
                        {item.title}
                        {!item.readAt && <span className="sr-only"> (unread)</span>}
                      </p>
                      <span className="rounded-full border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-faint">
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                    <p className="mt-1.5 text-[11px] text-faint">{formatDate(item.createdAt, true)}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {item.kind === 'announcement' && announcementIdFromHref(item.href) ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!item.readAt) markOne(item.id);
                            setAnnouncementId(announcementIdFromHref(item.href));
                          }}
                          className="text-[12px] font-semibold text-brand hover:text-brand-dark"
                        >
                          Read announcement
                        </button>
                      ) : item.href ? (
                        <Link
                          to={item.href}
                          onClick={() => !item.readAt && markOne(item.id)}
                          className="text-[12px] font-semibold text-brand hover:text-brand-dark"
                        >
                          Open
                        </Link>
                      ) : null}
                      {!item.readAt && (
                        <button
                          type="button"
                          onClick={() => markOne(item.id)}
                          className="text-[12px] font-medium text-muted hover:text-ink"
                        >
                          Mark as read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => dismiss(item.id)}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-muted hover:text-danger"
                      >
                        <Trash2Icon className="h-3.5 w-3.5" aria-hidden />
                        Dismiss
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => dismiss(item.id)}
                    aria-label={`Dismiss ${item.title}`}
                    className="mt-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-full text-faint transition-colors hover:bg-surface2 hover:text-ink sm:inline-flex"
                  >
                    <XIcon className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <AnnouncementModal announcementId={announcementId} onClose={() => setAnnouncementId(null)} />
    </div>
  );
}
