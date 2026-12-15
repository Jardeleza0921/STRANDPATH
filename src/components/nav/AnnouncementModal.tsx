import React, { useEffect, useState } from 'react';
import { MegaphoneIcon, PinIcon, XIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';

interface AnnouncementDetail {
  id: number;
  title: string;
  category: string;
  categoryLabel: string;
  summary: string;
  body: string;
  pinned: boolean;
  imageUrl: string | null;
  attachmentUrl: string | null;
  links: { label: string; url: string }[];
  publishedAt: string | null;
  createdAt: string;
}

/**
 * Read a full announcement from the notification bell. The server checks the
 * audience again for this exact announcement id, so a student can never open
 * an admin-only notice by guessing its number.
 */
export function AnnouncementModal({
  announcementId,
  onClose
}: {
  announcementId: number | null;
  onClose: () => void;
}) {
  const [item, setItem] = useState<AnnouncementDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!announcementId) {
      setItem(null);
      setError(null);
      return undefined;
    }
    let live = true;
    setLoading(true);
    setError(null);
    setItem(null);
    api
      .get<{ announcement: AnnouncementDetail }>(`/announcements/${announcementId}`)
      .then((result) => {
        if (live) setItem(result.announcement);
      })
      .catch((err) => {
        if (live) setError(errorMessage(err));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [announcementId]);

  useEffect(() => {
    if (!announcementId) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [announcementId, onClose]);

  if (!announcementId) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Announcement">
      <button type="button" aria-label="Close announcement" tabIndex={-1} onClick={onClose} className="absolute inset-0 h-full w-full cursor-default bg-ink/60 backdrop-blur-sm" />
      <div className="sp-menu-in relative z-10 flex max-h-[86vh] w-full max-w-[620px] flex-col overflow-hidden rounded-xl border border-line bg-surface text-ink shadow-pop">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-dark">
              <MegaphoneIcon className="h-3.5 w-3.5" aria-hidden />
              {item?.categoryLabel ?? 'Announcement'}
              {item?.pinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-[10px] text-warn">
                  <PinIcon className="h-3 w-3" aria-hidden /> Pinned
                </span>
              )}
            </p>
            <h2 className="mt-1 text-[17px] font-semibold leading-snug text-ink">{item?.title ?? 'Loading announcement…'}</h2>
            {item && (
              <p className="mt-1 text-[11.5px] text-faint">
                {formatDate(item.publishedAt ?? item.createdAt, true)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close announcement"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface2 hover:text-ink"
          >
            <XIcon className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading && (
            <div className="space-y-2" role="status" aria-label="Loading announcement">
              <div className="sp-skeleton h-3.5 w-3/4" />
              <div className="sp-skeleton h-3 w-full" />
              <div className="sp-skeleton h-3 w-5/6" />
            </div>
          )}
          {error && <p className="text-[13px] text-danger">{error}</p>}
          {item && (
            <>
              {item.summary && <p className="text-[13px] font-medium leading-relaxed text-ink">{item.summary}</p>}
              <div className="mt-3 whitespace-pre-wrap text-[13px] leading-relaxed text-muted">{item.body}</div>
              {item.imageUrl && (
                <img src={item.imageUrl} alt="" className="mt-4 max-h-[320px] w-full rounded-lg border border-line object-contain" />
              )}
              {item.links.length > 0 && (
                <ul className="mt-4 space-y-1.5">
                  {item.links.map((link) => (
                    <li key={link.url}>
                      <a href={link.url} target="_blank" rel="noreferrer" className="text-[12.5px] font-medium text-brand underline-offset-2 hover:underline">
                        {link.label || link.url}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {item.attachmentUrl && (
                <a href={item.attachmentUrl} target="_blank" rel="noreferrer" className="mt-4 inline-block text-[12.5px] font-medium text-brand hover:underline">
                  Open attachment
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Extract the announcement id from the notification link the server stores. */
export function announcementIdFromHref(href?: string | null): number | null {
  if (!href) return null;
  const match = href.match(/[?&]announcement=(\d+)/);
  return match ? Number(match[1]) : null;
}
