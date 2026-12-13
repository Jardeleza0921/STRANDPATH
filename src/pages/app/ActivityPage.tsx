import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2Icon,
  ChevronLeftIcon,
  ClockIcon,
  FileTextIcon,
  LifeBuoyIcon,
  PaperclipIcon,
  XIcon
} from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { ProgrammeActivity, StrandEvaluation, SubmissionDetail } from '../../types/api';
import { Button } from '../../components/ui/Button';
import {
  Alert,
  Card,
  Chip,
  ErrorState,
  Field,
  LoadingBlock,
  PageHeader,
  TextArea
} from '../../components/ui/Primitives';
import { ATTACHMENT_LIMITS, isAllowedAttachmentType } from '../../../shared/program.js';
import { activityStatusMeta, formatFileSize } from '../../lib/programUi';

interface ActivityResponse {
  activity: ProgrammeActivity;
  submission: SubmissionDetail | null;
  program: { id: number; name: string; progress: { completed: number; total: number; percent: number } };
}

interface PendingAttachment {
  name: string;
  type: string;
  size: number;
  data: string;
}

const READ_ONLY = ['submitted', 'under_review', 'completed'];

export function ActivityPage() {
  const { id = '' } = useParams();
  const [activity, setActivity] = useState<ProgrammeActivity | null>(null);
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [keepExistingAttachment, setKeepExistingAttachment] = useState(true);
  const [responses, setResponses] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [alternativeMessage, setAlternativeMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const apply = (data: ActivityResponse) => {
    setActivity(data.activity);
    setSubmission(data.submission);
    setAnswer(data.submission?.answer ?? data.activity.reflection ?? '');
    setKeepExistingAttachment(Boolean(data.submission?.attachment));
    if (data.submission?.attachment) setAttachment(null);
  };

  const load = () => {
    setError(null);
    api
      .get<ActivityResponse>(`/program-activities/${id}`)
      .then((data) => {
        apply(data);
        if (data.activity.status !== 'completed') {
          api.post(`/program-activities/${id}/start`).catch(() => undefined);
        }
      })
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(load, [id]);

  const steps = useMemo(() => (activity ? activity.instructions.split('\n').filter(Boolean) : []), [activity]);

  if (error) {
    return (
      <div className="px-4 py-10 sm:px-8">
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }
  if (!activity) return <LoadingBlock label="Loading activity…" />;

  const status = activity.status;
  const meta = activityStatusMeta[status];
  const readOnly = READ_ONLY.includes(status);
  const needsRevision = status === 'needs_revision';
  const canSubmitText = answer.trim().length >= 20;
  const existingAttachment = submission?.attachment ?? null;

  const pickFile = (file: File | null) => {
    setActionError(null);
    if (!file) return;
    if (!isAllowedAttachmentType(file.type)) {
      setActionError('Attach a PDF, PNG, JPEG, WebP image or plain text file.');
      return;
    }
    if (file.size > ATTACHMENT_LIMITS.maxBytes) {
      setActionError('Attachments must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setActionError('The file could not be read. Choose it again.');
        return;
      }
      setAttachment({ name: file.name, type: file.type, size: file.size, data: reader.result });
      setKeepExistingAttachment(false);
    };
    reader.onerror = () => setActionError('The file could not be read. Choose it again.');
    reader.readAsDataURL(file);
  };

  const attachmentPayload = () => {
    if (attachment) return attachment;
    if (!keepExistingAttachment) return null;
    return undefined;
  };

  const send = async (mode: 'draft' | 'submit') => {
    setBusy(mode);
    setActionError(null);
    setMessage(null);
    try {
      const body: Record<string, unknown> = {
        answer,
        attachment: attachmentPayload()
      };
      if (activity.check && activity.check.length) {
        body.responses = activity.check.map((_, index) => responses[index] ?? null);
      }
      const data = await api.post<{
        submission: SubmissionDetail;
        status: string;
        checkScore: number | null;
        checkFeedback: string | null;
        evaluation: StrandEvaluation | null;
      }>(`/program-activities/${id}/${mode}`, body);
      setSubmission(data.submission);
      setConfirming(false);
      setMessage(
        mode === 'draft'
          ? 'Draft saved. It does not count as complete until you submit it and it passes the automatic completion check.'
          : data.status === 'approved'
            ? `${data.checkFeedback ? `${data.checkFeedback} ` : ''}Approved by the automatic completion check. It now counts toward your progress.`
            : `${data.checkFeedback ? `${data.checkFeedback} ` : ''}Returned for revision. Read the check feedback, revise your work and resubmit.`
      );
      const refreshed = await api.get<ActivityResponse>(`/program-activities/${id}`);
      apply(refreshed);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const requestAlternative = async () => {
    setAlternativeMessage(null);
    try {
      await api.post('/support/tickets', {
        subject: `Alternative activity request: ${activity.title}`,
        category: 'improvement-programme',
        message: `I would like an alternative activity for "${activity.title}" (${activity.targetCategoryLabel}). The current one is difficult to complete because: `,
        priority: 'low'
      });
      setAlternativeMessage('Request sent to your guidance office as a support request. You can follow it on the Support page.');
    } catch (err) {
      setAlternativeMessage(errorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-[800px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link to="/app/program" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink">
        <ChevronLeftIcon className="h-4 w-4" aria-hidden />
        Back to Improvement Program
      </Link>

      <PageHeader
        eyebrow={`${activity.targetCategoryLabel} · ${activity.tier}`}
        title={activity.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Chip tone={meta.tone}>{meta.label}</Chip>
            {activity.strandSlug && <Chip>Strand {activity.strandSlug.toUpperCase()}</Chip>}
            <span className="text-[12.5px] text-muted">{meta.description}</span>
          </span>
        }
      />

      {message && (
        <div className="mt-4">
          <Alert tone="success">{message}</Alert>
        </div>
      )}
      {actionError && (
        <div className="mt-4">
          <Alert tone="danger">{actionError}</Alert>
        </div>
      )}

      {submission?.feedback && (needsRevision || status === 'completed') && (
        <div className="mt-4">
          <Alert tone={needsRevision ? 'warn' : 'success'} title={needsRevision ? 'Automatic check — revision needed' : 'Automatic completion check'}>
            <p className="whitespace-pre-wrap">{submission.feedback}</p>
            {submission.reviewedAt && (
              <p className="mt-1 text-[11.5px] opacity-80">Checked {formatDate(submission.reviewedAt, true)}</p>
            )}
          </Alert>
        </div>
      )}

      {submission?.evaluation && (needsRevision || status === 'completed') && (
        <EvaluationPanel evaluation={submission.evaluation} />
      )}

      <Card className="mt-6 p-6">
        <h2 className="text-[15px] font-semibold text-ink">What this activity develops</h2>
        <ul className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-muted">
          {activity.objectives.map((objective) => (
            <li key={objective} className="flex gap-2">
              <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-brand" aria-hidden />
              {objective}
            </li>
          ))}
        </ul>
        <h2 className="mt-6 text-[15px] font-semibold text-ink">Instructions</h2>
        <ol className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-ink">
          {steps.map((step, index) => (
            <li key={index} className="flex gap-2.5">
              <span className="text-[12px] font-semibold tabular-nums text-faint">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5 rounded-md bg-canvas px-4 py-3 text-[12.5px] leading-relaxed text-muted">
          <span className="font-medium text-ink">Submission requirements:</span> {activity.completionCriteria}
        </p>
      </Card>

      {activity.check && activity.check.length > 0 && (
        <Card className="mt-5 p-6">
          <h2 className="text-[15px] font-semibold text-ink">Self-check (optional)</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            This is not a grade and it does not decide your review. It is a quick way to notice whether the idea
            landed before you submit.
          </p>
          <ol className="mt-4 space-y-5">
            {activity.check.map((question, qIndex) => (
              <li key={question.prompt}>
                <fieldset disabled={readOnly}>
                  <legend className="text-[13.5px] font-medium text-ink">
                    {qIndex + 1}. {question.prompt}
                  </legend>
                  <div className="mt-2 space-y-1.5">
                    {question.options.map((option, oIndex) => (
                      <label
                        key={option}
                        className="flex items-start gap-2.5 rounded-md border border-line px-3 py-2 text-[13px] text-ink hover:border-ink/25"
                      >
                        <input
                          type="radio"
                          name={`check-${qIndex}`}
                          checked={responses[qIndex] === oIndex}
                          onChange={() => setResponses((prev) => ({ ...prev, [qIndex]: oIndex }))}
                          className="mt-0.5 h-3.5 w-3.5 text-brand focus:ring-brand"
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Card className="mt-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Your work</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Write your response and attach evidence if the activity asks for it. Saving a draft keeps the work
              private to you. Submitting runs the automatic completion check; only the result is recorded.
            </p>
          </div>
          {submission && (
            <div className="text-right text-[11.5px] text-faint">
              <p>Attempt {submission.revision || 1}</p>
              {submission.submittedAt && <p>Submitted {formatDate(submission.submittedAt, true)}</p>}
              {submission.reviewedAt && <p>Checked {formatDate(submission.reviewedAt, true)}</p>}
            </div>
          )}
        </div>

        <div className="mt-3">
          <Field label="Your answer" htmlFor="answer" hint="At least 40 characters, or attach a file that shows your work.">
            <TextArea
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="What did you do? What did you notice? What would you change next time?"
              disabled={readOnly || busy !== null}
              className="min-h-[160px]"
            />
          </Field>
          <p className="mt-1 text-[11px] text-faint">{answer.trim().length} characters</p>
        </div>

        <div className="mt-4">
          <p className="text-[12.5px] font-medium text-ink">Attachment (optional)</p>
          <p className="mt-0.5 text-[11.5px] text-muted">PDF, PNG, JPEG, WebP or TXT · up to 2 MB.</p>

          {attachment ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-canvas px-3 py-2">
              <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-ink">
                <PaperclipIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                <span className="truncate">{attachment.name}</span>
                <span className="text-[11px] text-faint">{formatFileSize(attachment.size)}</span>
              </span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachment(null);
                    if (fileInput.current) fileInput.current.value = '';
                  }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted hover:text-ink"
                >
                  <XIcon className="h-3.5 w-3.5" aria-hidden /> Remove
                </button>
              )}
            </div>
          ) : existingAttachment && keepExistingAttachment ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-canvas px-3 py-2">
              <a
                href={existingAttachment.data}
                download={existingAttachment.name}
                className="flex min-w-0 items-center gap-2 text-[12.5px] text-brand hover:text-brand-dark"
              >
                <FileTextIcon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">{existingAttachment.name}</span>
                <span className="text-[11px] text-faint">{formatFileSize(existingAttachment.size)}</span>
              </a>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setKeepExistingAttachment(false)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted hover:text-ink"
                >
                  <XIcon className="h-3.5 w-3.5" aria-hidden /> Remove
                </button>
              )}
            </div>
          ) : null}

          {!readOnly && (
            <div className="mt-2">
              <input
                ref={fileInput}
                type="file"
                accept={ATTACHMENT_LIMITS.extensions.join(',')}
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                disabled={busy !== null}
                className="block w-full text-[12.5px] text-muted file:mr-3 file:rounded-md file:border file:border-line file:bg-surface file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-ink"
              />
            </div>
          )}
        </div>

        {!readOnly && confirming && (
          <div className="mt-4 rounded-lg border border-brand-edge bg-brand-soft px-4 py-3">
            <p className="text-[13px] font-medium text-brand-dark">Submit this work for the completion check?</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-brand-dark/80">
              The check runs immediately. If it approves the work, the activity is complete and cannot be edited; if it returns the work, you can revise and resubmit.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => send('submit')} disabled={busy !== null || !canSubmitText}>
                {busy === 'submit' ? 'Submitting…' : 'Yes, submit for checking'}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirming(false)} disabled={busy !== null}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {!readOnly && !confirming && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={() => send('draft')} disabled={busy !== null}>
              {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </Button>
            <Button onClick={() => setConfirming(true)} disabled={busy !== null || !canSubmitText}>
              {needsRevision ? 'Review and resubmit' : 'Submit for checking'}
            </Button>
            <Button variant="ghost" onClick={requestAlternative}>
              <LifeBuoyIcon className="h-4 w-4" aria-hidden /> Request an alternative
            </Button>
          </div>
        )}

        {readOnly && (
          <div className="mt-4">
            <Alert
              tone={status === 'completed' ? 'success' : 'info'}
              title={
                status === 'completed'
                  ? 'Approved by the automatic completion check'
                  : 'Submitted'
              }
            >
              <span className="flex flex-wrap items-center gap-2">
                <ClockIcon className="h-4 w-4" aria-hidden />
                {status === 'completed'
                  ? 'This activity counts toward your programme progress.'
                  : 'This submission is locked. Return to the Improvement Program to see its current state.'}
              </span>
            </Alert>
          </div>
        )}

        {alternativeMessage && <p className="mt-2 text-[12.5px] text-muted">{alternativeMessage}</p>}
      </Card>

      {needsRevision && (
        <p className="mt-4 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
          <CheckCircle2Icon className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden />
          Your returned work keeps its earlier attempts in the record. Edit your answer and resubmit when ready.
        </p>
      )}
    </div>
  );
}

const CRITERION_STATUS: Record<string, string> = {
  met: 'Found',
  partial: 'Partly found',
  missing: 'Not found yet'
};

/**
 * Criteria-level result of the built-in evaluator. Deliberately labelled as
 * text analysis, not AI, and never presented as a final grade.
 */
function EvaluationPanel({ evaluation }: { evaluation: StrandEvaluation }) {
  return (
    <Card className="mt-5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">How your answer was read</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            Built-in text analysis checked your words against this activity’s draft criteria. It is not a grade.
          </p>
        </div>
        <div className="text-right">
          <p className="text-[22px] font-semibold tabular-nums text-ink">
            {evaluation.score}
            <span className="text-[13px] font-normal text-muted"> / {evaluation.maxScore}</span>
          </p>
          <p className="text-[11px] text-faint">
            {evaluation.percent}% · {Math.round(evaluation.confidence * 100)}% confidence
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-2">
        {evaluation.criteria.map((criterion) => (
          <li key={criterion.id} className="flex items-start gap-3 rounded-md border border-line px-3 py-2">
            <span
              aria-hidden
              className={`mt-[6px] h-2 w-2 shrink-0 rounded-full ${
                criterion.status === 'met' ? 'bg-brand' : criterion.status === 'partial' ? 'bg-warn' : 'bg-line'
              }`}
            />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-ink">{criterion.label}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                <span className="font-medium">{CRITERION_STATUS[criterion.status]}.</span> {criterion.looksFor}
              </p>
            </div>
            <span className="ml-auto shrink-0 text-[12px] tabular-nums text-muted">
              {criterion.points}/{criterion.maxPoints}
            </span>
          </li>
        ))}
      </ul>

      {evaluation.improvements.length > 0 && (
        <div className="mt-4 rounded-md bg-canvas px-4 py-3">
          <h3 className="text-[12.5px] font-semibold text-ink">Next steps</h3>
          <ul className="mt-1.5 space-y-1 text-[12.5px] leading-relaxed text-muted">
            {evaluation.improvements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {evaluation.reviewRequired && (
        <p className="mt-3 text-[12px] leading-relaxed text-warn">
          {evaluation.reviewReasons[0] ?? 'The automatic check is not certain about this work.'} Ask your teacher to go through
          it with you.
        </p>
      )}
    </Card>
  );
}
