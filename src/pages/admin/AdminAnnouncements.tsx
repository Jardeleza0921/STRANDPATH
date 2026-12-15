import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArchiveIcon,
  EyeIcon,
  MegaphoneIcon,
  PencilIcon,
  PinIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon
} from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Alert, Card, Chip, EmptyState, ErrorState, LoadingBlock, PageHeader } from '../../components/ui/Primitives';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_GRADES,
  type Announcement,
  type AnnouncementAudience,
  type AnnouncementCategory,
  type AnnouncementStatus
} from '../../../shared/announcements.js';

interface ListResponse {
  announcements: Announcement[];
  counts: { all: number; draft: number; published: number; archived: number };
}

interface FormState {
  title: string;
  category: AnnouncementCategory;
  summary: string;
  body: string;
  audience: AnnouncementAudience;
  gradeLevels: string[];
  pinned: boolean;
  status: AnnouncementStatus;
  imageUrl: string;
  attachmentUrl: string;
  links: { label: string; url: string }[];
  publishAt: string;
}

const emptyForm: FormState = {
  title: '',
  category: 'general',
  summary: '',
  body: '',
  audience: 'students',
  gradeLevels: [],
  pinned: false,
  status: 'draft',
  imageUrl: '',
  attachmentUrl: '',
  links: [],
  publishAt: ''
};

/** Convert an ISO time to the value a datetime-local input expects. */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const statusTone: Record<AnnouncementStatus, 'neutral' | 'success' | 'warn'> = {
  draft: 'neutral',
  published: 'success',
  archived: 'warn'
};

export function AdminAnnouncements() {
  const [data, setData] = useState<ListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (categoryFilter) params.set('category', categoryFilter);
    if (query.trim()) params.set('q', query.trim());
    const suffix = params.toString() ? `?${params.toString()}` : '';
    api
      .get<ListResponse>(`/admin/announcements${suffix}`)
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, [statusFilter, categoryFilter, query]);

  useEffect(() => {
    const timer = window.setTimeout(load, query ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, query]);

  const startCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError(null);
    setPreview(false);
    setFormOpen(true);
    setNotice(null);
  };

  const startEdit = (item: Announcement) => {
    setEditing(item);
    setForm({
      title: item.title,
      category: item.category,
      summary: item.summary,
      body: item.body,
      audience: item.audience,
      gradeLevels: item.gradeLevels,
      pinned: item.pinned,
      status: item.status,
      imageUrl: item.imageUrl ?? '',
      attachmentUrl: item.attachmentUrl ?? '',
      links: item.links,
      publishAt: toLocalInput(item.publishAt)
    });
    setFormError(null);
    setPreview(false);
    setFormOpen(true);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setFormError(null);
  };

  const payloadFor = (status: AnnouncementStatus) => ({
    title: form.title,
    category: form.category,
    summary: form.summary,
    body: form.body,
    audience: form.audience,
    gradeLevels: form.gradeLevels,
    pinned: form.pinned,
    status,
    imageUrl: form.imageUrl || null,
    attachmentUrl: form.attachmentUrl || null,
    links: form.links.filter((link) => link.url.trim()),
    publishAt: fromLocalInput(form.publishAt)
  });

  const save = async (nextStatus: AnnouncementStatus, { thenPublish = false }: { thenPublish?: boolean } = {}) => {
    setBusy(true);
    setFormError(null);
    setNotice(null);
    try {
      const payload = payloadFor(thenPublish ? 'draft' : nextStatus);
      if (editing) {
        await api.put(`/admin/announcements/${editing.id}`, payload);
        if (thenPublish) await api.post(`/admin/announcements/${editing.id}/publish`);
      } else {
        const created = await api.post<{ announcement: Announcement }>('/admin/announcements', payload);
        if (thenPublish) await api.post(`/admin/announcements/${created.announcement.id}/publish`);
      }
      setNotice(thenPublish || nextStatus === 'published' ? 'Announcement saved and published.' : 'Announcement saved.');
      closeForm();
      load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (id: number, action: 'publish' | 'archive') => {
    setBusy(true);
    setNotice(null);
    try {
      await api.post(`/admin/announcements/${id}/${action}`);
      setNotice(action === 'publish' ? 'Announcement published.' : 'Announcement archived.');
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const previewAnnouncement = useMemo(
    () => ({
      title: form.title || 'Untitled announcement',
      summary: form.summary || 'No summary yet.',
      body: form.body || 'No message yet.',
      categoryLabel: ANNOUNCEMENT_CATEGORIES.find((c) => c.id === form.category)?.label ?? '',
      date: fromLocalInput(form.publishAt) ?? new Date().toISOString()
    }),
    [form]
  );

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Communication"
        title="Updates & announcements"
        description="Write announcements for students, administrators or selected grade levels. Drafts stay private. Publishing creates one notification for each intended reader."
        actions={
          <Button onClick={startCreate} size="sm">
            <PlusIcon className="h-4 w-4" aria-hidden />
            New announcement
          </Button>
        }
      />

      {notice && (
        <div className="mt-4">
          <Alert tone="success" title="Saved">{notice}</Alert>
        </div>
      )}

      {formOpen && (
        <Card className="mt-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] font-semibold text-ink">
              {editing ? `Edit announcement #${editing.id}` : 'New announcement'}
            </h2>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPreview((value) => !value)}>
                <EyeIcon className="h-4 w-4" aria-hidden />
                {preview ? 'Hide preview' : 'Preview'}
              </Button>
              <Button variant="ghost" size="sm" onClick={closeForm} disabled={busy}>
                Cancel
              </Button>
            </div>
          </div>

          {formError && (
            <p role="alert" className="mt-3 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[12.5px] text-danger">
              {formError}
            </p>
          )}

          {preview && (
            <div className="mt-4 rounded-lg border border-dashed border-brand/50 bg-brand-soft/30 p-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-brand-dark">Preview as a reader sees it</p>
              <p className="mt-2 text-[11.5px] text-faint">
                {previewAnnouncement.categoryLabel} · {formatDate(previewAnnouncement.date, true)}
                {form.pinned ? ' · Pinned' : ''}
              </p>
              <p className="mt-1 text-[16px] font-semibold text-ink">{previewAnnouncement.title}</p>
              <p className="mt-1 text-[13px] text-muted">{previewAnnouncement.summary}</p>
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-ink">{previewAnnouncement.body}</p>
            </div>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <label className="block lg:col-span-2">
              <span className="text-[12px] font-medium text-ink">Title</span>
              <input
                value={form.title}
                maxLength={140}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
                placeholder="Short announcement title"
              />
            </label>

            <label className="block">
              <span className="text-[12px] font-medium text-ink">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as AnnouncementCategory })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
              >
                {ANNOUNCEMENT_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[12px] font-medium text-ink">Audience</span>
              <select
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value as AnnouncementAudience })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
              >
                {ANNOUNCEMENT_AUDIENCES.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </label>

            {form.audience === 'grades' && (
              <fieldset className="lg:col-span-2">
                <legend className="text-[12px] font-medium text-ink">Grade levels</legend>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {ANNOUNCEMENT_GRADES.map((grade) => {
                    const checked = form.gradeLevels.includes(grade);
                    return (
                      <label
                        key={grade}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] ${
                          checked ? 'border-brand bg-brand-soft text-brand-dark' : 'border-line text-muted'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setForm({
                              ...form,
                              gradeLevels: checked
                                ? form.gradeLevels.filter((item) => item !== grade)
                                : [...form.gradeLevels, grade]
                            })
                          }
                          className="sr-only"
                        />
                        {grade}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <label className="block lg:col-span-2">
              <span className="text-[12px] font-medium text-ink">Short summary</span>
              <textarea
                value={form.summary}
                maxLength={280}
                rows={2}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
                placeholder="One or two sentences shown in the list and notification"
              />
            </label>

            <label className="block lg:col-span-2">
              <span className="text-[12px] font-medium text-ink">Full message</span>
              <textarea
                value={form.body}
                maxLength={8000}
                rows={7}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
                placeholder="Write the full announcement in clear, simple words."
              />
            </label>

            <label className="block">
              <span className="text-[12px] font-medium text-ink">Optional image link</span>
              <input
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
                placeholder="https://… or /path"
              />
            </label>

            <label className="block">
              <span className="text-[12px] font-medium text-ink">Optional attachment link</span>
              <input
                value={form.attachmentUrl}
                onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
                placeholder="https://… or /path"
              />
            </label>

            <label className="block">
              <span className="text-[12px] font-medium text-ink">Schedule publication (optional)</span>
              <input
                type="datetime-local"
                value={form.publishAt}
                onChange={(e) => setForm({ ...form, publishAt: e.target.value })}
                className="sp-input mt-1 w-full rounded-lg px-3 py-2 text-[13.5px]"
              />
              <span className="mt-1 block text-[11px] text-faint">
                Leave empty to publish as soon as you press Publish.
              </span>
            </label>

            <label className="flex items-center gap-2 self-end py-2 text-[12.5px] text-ink">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                className="h-4 w-4 rounded border-line"
              />
              Pin this announcement at the top
            </label>

            <div className="lg:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-ink">Reference links (optional)</span>
                {form.links.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, links: [...form.links, { label: '', url: '' }] })}
                    className="text-[12px] font-medium text-brand hover:text-brand-dark"
                  >
                    + Add link
                  </button>
                )}
              </div>
              {form.links.length > 0 && (
                <div className="mt-2 space-y-2">
                  {form.links.map((link, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2">
                      <input
                        value={link.label}
                        onChange={(e) => {
                          const next = [...form.links];
                          next[index] = { ...next[index], label: e.target.value };
                          setForm({ ...form, links: next });
                        }}
                        placeholder="Label"
                        className="sp-input w-[160px] rounded-lg px-2.5 py-1.5 text-[12.5px]"
                      />
                      <input
                        value={link.url}
                        onChange={(e) => {
                          const next = [...form.links];
                          next[index] = { ...next[index], url: e.target.value };
                          setForm({ ...form, links: next });
                        }}
                        placeholder="https://…"
                        className="sp-input min-w-[200px] flex-1 rounded-lg px-2.5 py-1.5 text-[12.5px]"
                      />
                      <button
                        type="button"
                        aria-label="Remove link"
                        onClick={() => setForm({ ...form, links: form.links.filter((_, i) => i !== index) })}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-faint hover:bg-surface2 hover:text-danger"
                      >
                        <Trash2Icon className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
            <Button onClick={() => void save('draft')} disabled={busy} variant="secondary" size="sm">
              Save draft
            </Button>
            <Button onClick={() => void save('published', { thenPublish: true })} disabled={busy} size="sm">
              <SendIcon className="h-4 w-4" aria-hidden />
              Save and publish
            </Button>
          </div>
        </Card>
      )}

      <Card className="mt-5 p-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <label className="block">
            <span className="sr-only">Search announcements</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or message"
              className="sp-input w-full rounded-lg px-3 py-2 text-[13px]"
            />
          </label>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="sp-input rounded-lg px-3 py-2 text-[13px]"
          >
            <option value="">All statuses</option>
            <option value="draft">Drafts</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="sp-input rounded-lg px-3 py-2 text-[13px]"
          >
            <option value="">All categories</option>
            {ANNOUNCEMENT_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
      </Card>

      {error && <div className="mt-5"><ErrorState message={error} onRetry={load} /></div>}
      {!data && !error && <LoadingBlock label="Loading announcements…" />}

      {data && (
        <>
          <div className="mt-5 flex flex-wrap gap-2 text-[12px] text-muted">
            <Chip>All {data.counts.all}</Chip>
            <Chip>Drafts {data.counts.draft}</Chip>
            <Chip tone="success">Published {data.counts.published}</Chip>
            <Chip tone="warn">Archived {data.counts.archived}</Chip>
          </div>

          {data.announcements.length === 0 ? (
            <Card className="mt-4">
              <EmptyState
                icon={MegaphoneIcon}
                title="No announcements match these filters"
                description="Create an announcement to share an update, a curriculum notice or a reminder with the right readers."
                action={<Button onClick={startCreate} size="sm" variant="secondary">New announcement</Button>}
              />
            </Card>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.announcements.map((item) => (
                <li key={item.id}>
                  <Card className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Chip tone={statusTone[item.status]}>{item.status}</Chip>
                          <Chip>{item.categoryLabel}</Chip>
                          <Chip>{item.audienceLabel}{item.audience === 'grades' ? `: ${item.gradeLevels.join(', ')}` : ''}</Chip>
                          {item.pinned && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-brand-dark">
                              <PinIcon className="h-3 w-3" aria-hidden /> Pinned
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-[14.5px] font-semibold text-ink">{item.title}</h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.summary}</p>
                        <p className="mt-1.5 text-[11px] text-faint">
                          {item.status === 'published'
                            ? `Published ${formatDate(item.publishedAt ?? item.publishAt, true)}`
                            : `Updated ${formatDate(item.updatedAt, true)}`}
                          {item.publishAt && item.publishAt > new Date().toISOString() ? ' · Scheduled' : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1.5">
                        <Button variant="secondary" size="sm" onClick={() => startEdit(item)}>
                          <PencilIcon className="h-3.5 w-3.5" aria-hidden /> Edit
                        </Button>
                        {item.status !== 'published' && (
                          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void runAction(item.id, 'publish')}>
                            <SendIcon className="h-3.5 w-3.5" aria-hidden /> Publish
                          </Button>
                        )}
                        {item.status !== 'archived' && (
                          <Button variant="ghost" size="sm" disabled={busy} onClick={() => void runAction(item.id, 'archive')}>
                            <ArchiveIcon className="h-3.5 w-3.5" aria-hidden /> Archive
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
