import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleIcon,
  ClockIcon,
  FileTextIcon,
  MessageSquareWarningIcon,
  SparklesIcon
} from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { STATIC_STORAGE_NOTICE, isStaticMode } from '../../lib/mode';
import { DashboardData, Programme, ProgrammeActivity } from '../../types/api';
import { Button } from '../../components/ui/Button';
import {
  Alert,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  LoadingBlock,
  PageHeader,
  ScoreBar
} from '../../components/ui/Primitives';
import { CircularProgress } from '../../components/ui/CircularProgress';
import { activityStatusMeta } from '../../lib/programUi';

function ActivityRow({ activity }: { activity: ProgrammeActivity }) {
  const meta = activityStatusMeta[activity.status];
  return (
    <Card className="sp-card-interactive overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11.5px] font-semibold tabular-nums text-faint">
              {String(activity.sequence).padStart(2, '0')}
            </span>
            <Chip tone={meta.tone}>{meta.label}</Chip>
            <span className="text-[11.5px] text-muted">{activity.targetCategoryLabel}</span>
            <span className="text-[11.5px] text-faint">{activity.minutes} min</span>
            {activity.submission?.evaluation &&
              activity.submission.evaluation.evaluationStatus !== 'failed' &&
              activity.submission.evaluation.maxScore > 0 && (
                <Chip tone={activity.status === 'completed' ? 'success' : 'warn'}>
                  {activity.submission.evaluation.classification
                    ? `${activity.submission.evaluation.classification.replace('_', ' ')} · `
                    : ''}
                  Score {activity.submission.evaluation.percent}% ({activity.submission.evaluation.score}/
                  {activity.submission.evaluation.maxScore})
                </Chip>
              )}
          </div>
          <h3 className="mt-1.5 text-[15.5px] font-semibold text-ink">{activity.title}</h3>
          <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{activity.instructions}</p>
          {activity.submission?.feedback && activity.status === 'needs_revision' && (
            <p className="mt-2 rounded-md border border-warn/30 bg-warn-soft px-3 py-2 text-[12px] leading-relaxed text-warn">
              <span className="font-semibold">Evaluation:</span> {activity.submission.feedback}
            </p>
          )}
          <p className="mt-1.5 text-[11.5px] text-faint">
            {activity.submission?.submittedAt
              ? `Submitted ${formatDate(activity.submission.submittedAt, true)}`
              : activity.status === 'not_started'
                ? 'Not submitted yet'
                : 'Draft saved'}
            {activity.submission?.attachment ? ` · ${activity.submission.attachment.name}` : ''}
          </p>
        </div>
        <Button to={`/app/program/activities/${activity.id}`} variant="secondary" size="sm">
          {activity.status === 'not_started' ? 'Open activity' : activity.status === 'completed' ? 'Review' : 'Continue'}
        </Button>
      </div>
    </Card>
  );
}

function StatusGroup({
  title,
  description,
  activities
}: {
  title: string;
  description: string;
  activities: ProgrammeActivity[];
}) {
  if (!activities.length) return null;
  return (
    <section className="mt-6">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
        {title} <span className="text-[13px] font-normal tabular-nums text-muted">({activities.length})</span>
      </h2>
      <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>
      <div className="mt-3 space-y-2.5">
        {activities.map((activity) => (
          <ActivityRow key={activity.id} activity={activity} />
        ))}
      </div>
    </section>
  );
}

export function Program() {
  const [program, setProgram] = useState<Programme | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    return Promise.all([api.get<{ program: Programme | null }>('/programs/current'), api.get<DashboardData>('/dashboard')])
      .then(([p, d]) => {
        setProgram(p.program);
        setDashboard(d);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const generate = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const data = await api.post<{ program: Programme }>('/programs/generate', {});
      setProgram(data.program);
      setDashboard(await api.get<DashboardData>('/dashboard'));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="px-4 py-10 sm:px-8">
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }
  if (loading || !dashboard) return <LoadingBlock label="Loading your improvement programme…" />;

  const strand = dashboard.selectedStrand;
  const progress = program?.progress;
  const activities = program?.activities ?? [];
  const group = (statuses: string[]) => activities.filter((activity) => statuses.includes(activity.status));

  const strandLabel = strand ? strand.toUpperCase() : null;

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Strand assistance"
        title="Improvement Program"
        description={
          program
            ? `Practice built for ${strandLabel ?? program.strandSlug.toUpperCase()}, sequenced from your latest assessment. Work is checked against each activity's rubric and counts only when it passes.`
            : 'A working programme of strand-specific activities: read the instructions, submit your work, and get a built-in rubric evaluation.'
        }
        actions={
          <>
            <Button to="/app/development" variant="secondary" size="sm">
              Development journey
            </Button>
            {program && (
              <Button to="/app/progress" variant="secondary" size="sm">
                Progress
              </Button>
            )}
          </>
        }
      />

      {actionError && (
        <div className="mt-4">
          <Alert tone="danger">{actionError}</Alert>
        </div>
      )}

      {!program ? (
        <div className="mt-6">
          {strand ? (
            <Card className="p-6">
              <div className="flex items-start gap-3">
                <SparklesIcon className="mt-0.5 h-5 w-5 text-brand" aria-hidden />
                <div>
                  <h2 className="text-[16px] font-semibold text-ink">
                    Generate your {strandLabel} programme
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    STRANDPATH will read your latest pre-assessment, choose up to three dimensions that matter for{' '}
                    {strandLabel}, and pick activities written for that strand. If no activities exist for the strand,
                    the programme says so instead of inventing work.
                  </p>
                  <ul className="mt-3 space-y-1 text-[12.5px] text-muted">
                    <li>• Every activity is tied to {strandLabel} and a dimension it develops.</li>
                    <li>• You save drafts and submit when ready; nothing counts as complete until it passes the rubric check.</li>
                    <li>• If the work does not pass, the evaluation explains what to add and you can revise and resubmit.</li>
                  </ul>
                  <div className="mt-4">
                    <Button onClick={generate} disabled={busy}>
                      {busy ? 'Building programme…' : 'Generate my programme'}
                      {!busy && <ArrowRightIcon className="h-4 w-4" aria-hidden />}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <EmptyState
              icon={SparklesIcon}
              title="Choose a strand first"
              description="Programmes are built around the strand you choose. Review your results and select one — you can change it later and your earlier work stays on record."
              action={
                <Button to={dashboard.assessment.latestPre ? '/app/results' : '/app/assessment'}>
                  {dashboard.assessment.latestPre ? 'Review results' : 'Take the assessment'}
                </Button>
              }
            />
          )}
        </div>
      ) : (
        <>
          <Card className="mt-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone="brand">Strand: {strandLabel ?? program.strandSlug.toUpperCase()}</Chip>
                  <Chip tone={program.status === 'completed' ? 'success' : 'neutral'}>
                    Programme {program.status}
                  </Chip>
                </div>
                <h2 className="mt-2 text-[18px] font-semibold tracking-[-0.01em] text-ink">{program.name}</h2>
                <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{program.goal}</p>
                <p className="mt-2 text-[11.5px] text-faint">
                  Started {formatDate(program.createdAt)} · follow-up assessment recommended after{' '}
                  {program.reassessmentAfterDays} days
                </p>
                {program.targetCategories.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {program.targetCategories.map((category) => (
                      <Chip key={category.key}>{category.label}</Chip>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-4">
                <CircularProgress
                  percent={progress?.percent ?? 0}
                  value={`${progress?.completed ?? 0}/${progress?.total ?? 0}`}
                  label="Passed activities"
                  caption={progress?.hasActivities ? `${progress.percent}% passed` : 'No activities yet'}
                  tone="success"
                  size={104}
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Passed', value: progress?.completed ?? 0 },
                { label: 'In progress', value: progress?.inProgress ?? 0 },
                { label: 'Needs revision', value: progress?.needsRevision ?? 0 },
                { label: 'Not started', value: progress?.notStarted ?? 0 }
              ].map((item) => (
                <div key={item.label} className="rounded-md border border-line bg-canvas px-3.5 py-3">
                  <p className="text-[20px] font-semibold tabular-nums leading-none text-ink">{item.value}</p>
                  <p className="mt-1 text-[11.5px] text-muted">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 text-[11.5px] text-muted">
                <span>Passed work counts toward your programme</span>
                <span className="tabular-nums">
                  {progress?.completed ?? 0} of {progress?.total ?? 0} passed
                </span>
              </div>
              <div className="mt-1.5">
                <ScoreBar percent={progress?.percent ?? 0} tone="success" label="Passed programme activities" />
              </div>
            </div>

            {program.scores && (
              <div className="mt-5 border-t border-line pt-4">
                <h3 className="text-[13px] font-semibold text-ink">Activity scores from your saved evaluations</h3>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                  Only work that meets the passing rules counts toward progress. A high score does not pass work with a missing required part or a wrong calculation. Pending and failed checks are not scored.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Evaluated', value: program.scores.evaluated },
                    { label: 'Awaiting check', value: program.scores.awaitingEvaluation },
                    { label: 'Needs teacher review', value: program.scores.requiresReview },
                    {
                      label: 'Average score',
                      value: program.scores.averagePercent === null ? '—' : `${program.scores.averagePercent}%`
                    }
                  ].map((item) => (
                    <div key={item.label} className="rounded-md border border-line bg-canvas px-3.5 py-3">
                      <p className="text-[19px] font-semibold tabular-nums leading-none text-ink">{item.value}</p>
                      <p className="mt-1 text-[11.5px] text-muted">{item.label}</p>
                    </div>
                  ))}
                </div>
                {(program.scores.strengths.length > 0 || program.scores.needsImprovement.length > 0) && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {program.scores.strengths.length > 0 && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">Strengths shown in your work</p>
                        <ul className="mt-1.5 space-y-1 text-[12.5px] text-ink">
                          {program.scores.strengths.map((item) => (
                            <li key={item.label}>• {item.label} <span className="text-faint">({item.count})</span></li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {program.scores.needsImprovement.length > 0 && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">Areas to improve</p>
                        <ul className="mt-1.5 space-y-1 text-[12.5px] text-ink">
                          {program.scores.needsImprovement.map((item) => (
                            <li key={item.label}>• {item.label} <span className="text-faint">({item.count})</span></li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Card>

          {activities.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon={FileTextIcon}
                title="This programme has no activities"
                description="No activities are attached to this programme, so there is no progress to report. Generate a new programme or ask your guidance office for help."
              />
            </div>
          ) : (
            <>
              <StatusGroup
                title="Not passed — revision required"
                description="The rubric check asked for changes. Open the activity to read the feedback and resubmit."
                activities={group(['needs_revision'])}
              />
              <StatusGroup
                title="In progress"
                description="Saved drafts. They do not count as complete."
                activities={group(['in_progress'])}
              />
              <StatusGroup
                title="Not started"
                description="Activities you have not opened yet."
                activities={group(['not_started'])}
              />
              <StatusGroup
                title="Passed"
                description="Work that passed the activity rubric. Only these count toward progress."
                activities={group(['completed'])}
              />
            </>
          )}

          {program.status === 'completed' && (
            <div className="mt-6">
              <Alert tone="success" title="Programme complete">
                <span className="flex flex-wrap items-center gap-2">
                  Every activity has passed. A post-assessment compares your current answers with your
                  baseline.
                  <Button to="/app/post-assessment" size="sm">
                    Take the post-assessment
                  </Button>
                </span>
              </Alert>
            </div>
          )}

          <p className="mt-6 flex flex-wrap items-center gap-2 text-[12px] leading-relaxed text-faint">
            <MessageSquareWarningIcon className="h-3.5 w-3.5" aria-hidden />
            If an activity does not fit your situation, use “Request an alternative” on its page. Changing strand
            rebuilds the plan but never deletes your earlier submissions — see{' '}
            <Link to="/app/results" className="font-medium text-brand hover:text-brand-dark">
              your results
            </Link>{' '}
            to choose another strand.
          </p>
        </>
      )}

      {!program && activities.length === 0 && strand && (
        <p className="mt-4 flex items-center gap-1.5 text-[11.5px] text-faint">
          <ClockIcon className="h-3.5 w-3.5" aria-hidden /> Nothing is marked complete until it passes the rubric check.
        </p>
      )}

      {dashboard.program && !program && (
        <div className="mt-4">
          <Alert tone="info">
            Your dashboard lists a programme that could not be loaded. Reload the page, or ask your guidance office for
            help.
          </Alert>
        </div>
      )}

      {isStaticMode() && (
        <p className="mt-6 rounded-lg border border-line bg-canvas px-4 py-3 text-[11.5px] leading-relaxed text-muted">
          <span className="font-medium text-ink">This static build:</span> drafts, submissions and rubric checks
          are kept in this browser only. {STATIC_STORAGE_NOTICE} Another device or browser cannot see work saved
          here; use the optional server backend for shared school records.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button to="/app/activities" variant="ghost" size="sm">
          <CheckCircle2Icon className="h-4 w-4" aria-hidden /> Activity list
        </Button>
        <Button to="/app/support" variant="ghost" size="sm">
          <CircleIcon className="h-4 w-4" aria-hidden /> Ask for help
        </Button>
      </div>
    </div>
  );
}
