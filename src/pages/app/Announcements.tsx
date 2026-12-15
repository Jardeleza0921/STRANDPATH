import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLinkIcon, MegaphoneIcon, PaperclipIcon, PinIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Alert, Card, Chip, EmptyState, ErrorState, LoadingBlock, PageHeader } from '../../components/ui/Primitives';
import type { Announcement } from '../../../shared/announcements.js';

interface ResponseShape {
  announcements: Announcement[];
  note: string;
}

/**
 * Published announcements meant for this account. The server (or local store)
 * filters by role and grade level before sending the list.
 */
export function Announcements() {
  const [data, setData] = useState<ResponseShape | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const openedId = Number(params.get('announcement') ?? 0) || null;

  const load = useCallback(() => {
    setError(null);
    api
      .get<ResponseShape>('/announcements')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  useEffect(load, [load]);

  const categories = useMemo(() => {
    const ids = new Set((data?.announcements ?? []).map((item) => item.category));
    const map = new Map<string, string>();
    for (const item of data?.announcements ?? []) map.set(item.category, item.categoryLabel);
    return [...ids].map((id) => ({ id, label: map.get(id) ?? id }));
  }, [data]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (data?.announcements ?? [])
      .filter((item) => category === 'all' || item.category === category)
      .filter(
        (item) =>
          !term ||
          item.title.toLowerCase().includes(term) ||
          item.summary.toLowerCase().includes(term) ||
          item.body.toLowerCase().includes(term)
      );
  }, [data, category, query]);

  if (error) {
    return (
      <div className="px-4 py-10 sm:px-8">
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }
  if (!data) return <LoadingBlock label="Loading announcements…" />;

  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Updates"
        title="Announcements"
        description="Updates, curriculum notices and reminders from the STRANDPATH team. Only announcements meant for your grade and account are shown."
      />

      {data.announcements.length === 0 ? (
        <Card className="mt-6">
          <EmptyState
            icon={MegaphoneIcon}
            title="No announcements yet"
            description="When the STRANDPATH team publishes an update for you, it appears here and in your notifications."
          />
        </Card>
      ) : (
        <>
          <Card className="mt-6 p-4">
            <div className="grid gap-2 sm:grid-cols-[1fr_200px]">
              <label className="block">
                <span className="sr-only">Search announcements</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search announcements"
                  className="sp-input w-full rounded-lg px-3 py-2 text-[13px]"
                />
              </label>
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="sp-input rounded-lg px-3 py-2 text-[13px]"
              >
                <option value="all">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </div>
          </Card>

          {visible.length === 0 ? (
            <Card className="mt-4">
              <EmptyState
                icon={MegaphoneIcon}
                title="No announcements match your filter"
                description="Try another category or clear the search."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setQuery('');
                      setCategory('all');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <ul className="mt-4 space-y-4">
              {visible.map((item) => {
                const open = openedId === item.id;
                return (
                  <li key={item.id} id={`announcement-${item.id}`}>
                    <Card className={`p-5 sm:p-6 ${item.pinned ? 'border-brand/50' : ''}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip tone="brand">{item.categoryLabel}</Chip>
                        {item.pinned && (
                          <Chip tone="warn">
                            <span className="inline-flex items-center gap-1">
                              <PinIcon className="h-3 w-3" aria-hidden /> Pinned
                            </span>
                          </Chip>
                        )}
                        <span className="text-[11.5px] text-faint">
                          {formatDate(item.publishAt ?? item.publishedAt, true)}
                        </span>
                      </div>

                      <h2 className="mt-2.5 text-[17px] font-semibold tracking-[-0.01em] text-ink">{item.title}</h2>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{item.summary}</p>

                      {open ? (
                        <>
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt=""
                              loading="lazy"
                              className="mt-4 max-h-[320px] w-full rounded-lg border border-line object-cover"
                            />
                          )}
                          <div className="mt-4 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">{item.body}</div>
                          {item.links.length > 0 && (
                            <div className="mt-4 border-t border-line pt-3">
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint">Reference links</p>
                              <ul className="mt-1.5 space-y-1">
                                {item.links.map((link) => (
                                  <li key={link.url}>
                                    <a
                                      href={link.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline"
                                    >
                                      {link.label}
                                      <ExternalLinkIcon className="h-3 w-3" aria-hidden />
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {item.attachmentUrl && (
                            <a
                              href={item.attachmentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand hover:underline"
                            >
                              <PaperclipIcon className="h-3.5 w-3.5" aria-hidden />
                              Open attachment
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setParams({}, { replace: true })}
                            className="mt-4 text-[12px] font-medium text-muted hover:text-ink"
                          >
                            Show less
                          </button>
                        </>
                      ) : (
                        <Link
                          to={`/app/announcements?announcement=${item.id}`}
                          className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand hover:text-brand-dark"
                        >
                          Read full announcement →
                        </Link>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <div className="mt-5">
        <Alert tone="info" title="About announcements">
          {data.note} Announcements are separate from your personal notifications, which are created by your own activity.
        </Alert>
      </div>
    </div>
  );
}
