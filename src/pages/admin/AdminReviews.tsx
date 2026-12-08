import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2Icon,
  ClipboardCheckIcon,
  FileTextIcon,
  RotateCcwIcon,
  SearchIcon
} from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { AdminSubmissionDetail, AdminSubmissionRow } from '../../types/api';
import { Button } from '../../components/ui/Button';
import {
  Alert,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Field,
  LoadingBlock,
  PageHeader,
  TextArea
} from '../../components/ui/Primitives';
import { formatFileSize, submissionStatusLabel } from '../../lib/programUi';

const filters = [
  { value: '', label: 'All submitted' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under review' },
  { value: 'needs_revision', label: 'Needs revision' },
  { value: 'approved', label: 'Approved' }
];

const toneFor = (status: string) =>
  status === 'approved'
    ? 'success'
    : status === 'needs_revision'
      ? 'warn'
      : status === 'submitted' || status === 'under_review'
        ? 'accent'
        : 'neutral';

interface QueueResponse {
  submissions: AdminSubmissionRow[];
  counts: { submitted: number; underReview: number; needsRevision: number; approved: number };
}

export function AdminReviews() {
  const [filter, setFilter] = useState('submitted');
  const [queue, setQueue] = useState<QueueResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminSubmissionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadQueue = useCallback(() => {
    setError(null);
    return api
      .get<QueueResponse>(`/admin/submissions${filter ? `?status=${filter}` : ''}`)
      .then((data) => {
        setQueue(data);
        setSelectedId((current) => {
          if (current && data.submissions.some((row) => row.id === current)) return current;
          return data.submissions[0]?.id ?? null;
        });
      })
      .catch((err) => setError(errorMessage(err)));
  }, [filter]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailError(null);
    api
      .get<{ submission: AdminSubmissionDetail }>(`/admin/submissions/${selectedId}`)
      .then((data) => {
        if (!active) return;
        setDetail(data.submission);
        setFeedback(data.submission.feedback ?? '');
      })
      .catch((err) => {
        if (active) setDetailError(errorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const review = async (decision: 'under_review' | 'approved' | 'needs_revision') => {
    if (!detail) return;
    setBusy(decision);
    setDetailError(null);
    setMessage(null);
    try {
      const data = await api.post<{ submission: AdminSubmissionDetail }>(`/admin/submissions/${detail.id}/review`, {
        decision,
        feedback
      });
      setDetail(data.submission);
      setMessage(
        decision === 'approved'
          ? 'Approved. The activity now counts toward this student’s programme progress.'
          : decision === 'needs_revision'
            ? 'Returned for revision. The student can now edit and resubmit.'
            : 'Review started.'
      );
      await loadQueue();
    } catch (err) {
      setDetailError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Improvement programme"
        title="Programme reviews"
        description="Read submitted work, approve it, or return it with feedback. Only an administrator can make a review decision; students cannot approve their own work."
        actions={
          queue ? (
            <div className="flex flex-wrap gap-1.5">
              <Chip tone="accent">{queue.counts.submitted} submitted</Chip>
              <Chip tone="warn">{queue.counts.needsRevision} returned</Chip>
              <Chip tone="success">{queue.counts.approved} approved</Chip>
            </div>
          ) : undefined
        }
      />

      <div className="mt-5 flex flex-wrap gap-1.5" role="group" aria-label="Filter submissions">
        {filters.map((item) => (
          <button
            key={item.value || 'all'}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
              filter === item.value
                ? 'border-brand bg-brand-soft text-brand-dark'
                : 'border-line bg-surface text-muted hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4">
          <ErrorState message={error} onRetry={loadQueue} />
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div>
          {!queue ? (
            <LoadingBlock label="Loading submissions…" />
          ) : queue.submissions.length === 0 ? (
            <EmptyState
              icon={ClipboardCheckIcon}
              title="Nothing in this queue"
              description="No submissions match this filter. Work appears here after a student submits an activity."
            />
          ) : (
            <ul className="space-y-2" aria-label="Submissions">
              {queue.submissions.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(row.id)}
                    aria-current={selectedId === row.id}
                    className={`w-full rounded-lg border px-4 py-3 text-left transition-colors ${
                      selectedId === row.id
                        ? 'border-brand bg-brand-soft/60'
                        : 'border-line bg-surface hover:border-ink/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 truncate text-[13px] font-semibold text-ink">{row.student.name}</p>
                      <Chip tone={toneFor(row.status)}>{submissionStatusLabel[row.status]}</Chip>
                    </div>
                    <p className="mt-1 truncate text-[12px] text-muted">{row.activity.title}</p>
                    <p className="mt-0.5 text-[11.5px] text-faint">
                      {row.activity.strandCode} · attempt {row.revision || 1}
                      {row.submittedAt ? ` · ${formatDate(row.submittedAt)}` : ''}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          {message && (
            <div className="mb-4">
              <Alert tone="success">{message}</Alert>
            </div>
          )}
          {!selectedId ? (
            <Card className="p-6 text-[13px] text-muted">
              <span className="flex items-center gap-2">
                <SearchIcon className="h-4 w-4" aria-hidden /> Choose a submission to read the work.
              </span>
            </Card>
          ) : !detail ? (
            detailError ? (
              <ErrorState message={detailError} />
            ) : (
              <LoadingBlock label="Loading submission…" />
            )
          ) : (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-faint">
                    {detail.activity.strandCode} · {detail.program.name}
                  </p>
                  <h2 className="mt-1 text-[18px] font-semibold tracking-[-0.01em] text-ink">
                    {detail.activity.title}
                  </h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    <Link to={`/admin/students/${detail.student.id}`} className="text-brand hover:text-brand-dark">
                      {detail.student.name}
                    </Link>{' '}
                    · {detail.student.email}
                  </p>
                </div>
                <Chip tone={toneFor(detail.status)}>{submissionStatusLabel[detail.status]}</Chip>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-[12px] sm:grid-cols-4">
                {[
                  ['Attempt', String(detail.revision || 1)],
                  ['Submitted', detail.submittedAt ? formatDate(detail.submittedAt, true) : '—'],
                  ['Reviewed', detail.reviewedAt ? formatDate(detail.reviewedAt, true) : '—'],
                  ['Programme', `${detail.program.progressPercent}% approved`]
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md bg-canvas px-3 py-2">
                    <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">{label}</dt>
                    <dd className="mt-0.5 text-[12px] text-ink">{value}</dd>
                  </div>
                ))}
              </dl>

              {detailError && (
                <div className="mt-4">
                  <Alert tone="danger">{detailError}</Alert>
                </div>
              )}

              <div className="mt-5">
                <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-faint">Student response</p>
                <p className="mt-2 whitespace-pre-wrap rounded-lg border border-line bg-surface2/40 px-4 py-3 text-[13.5px] leading-relaxed text-ink">
                  {detail.answer || 'No written answer.'}
                </p>
                {detail.attachment ? (
                  <a
                    href={detail.attachment.data}
                    download={detail.attachment.name}
                    className="mt-2 inline-flex items-center gap-2 text-[12.5px] font-medium text-brand hover:text-brand-dark"
                  >
                    <FileTextIcon className="h-4 w-4" aria-hidden />
                    {detail.attachment.name}
                    <span className="text-[11px] font-normal text-faint">
                      {formatFileSize(detail.attachment.size)}
                    </span>
                  </a>
                ) : (
                  <p className="mt-2 text-[12px] text-faint">No attachment.</p>
                )}
              </div>

              <div className="mt-5">
                <Field label="Feedback to the student" htmlFor="feedback" hint="Required when returning work for revision.">
                  <TextArea
                    id="feedback"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    disabled={detail.status === 'approved'}
                    placeholder="Say what is working and exactly what needs to change."
                  />
                </Field>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {detail.status === 'submitted' && (
                  <Button variant="secondary" size="sm" onClick={() => review('under_review')} disabled={busy !== null}>
                    {busy === 'under_review' ? 'Saving…' : 'Mark under review'}
                  </Button>
                )}
                {detail.status !== 'approved' && (
                  <>
                    <Button size="sm" onClick={() => review('approved')} disabled={busy !== null}>
                      <CheckCircle2Icon className="h-4 w-4" aria-hidden />
                      {busy === 'approved' ? 'Approving…' : 'Approve activity'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => review('needs_revision')}
                      disabled={busy !== null || feedback.trim().length < 5}
                    >
                      <RotateCcwIcon className="h-4 w-4" aria-hidden />
                      {busy === 'needs_revision' ? 'Returning…' : 'Return for revision'}
                    </Button>
                  </>
                )}
              </div>

              {detail.events.length > 0 && (
                <div className="mt-5 border-t border-line pt-3">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-faint">History</p>
                  <ul className="mt-2 space-y-1.5 text-[11.5px] text-muted">
                    {detail.events.map((event) => (
                      <li key={event.id}>
                        {formatDate(event.createdAt, true)} · {event.action.replace(/_/g, ' ')} · {event.actorName}
                        {event.note ? ` — ${event.note}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
