import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, CheckCircle2Icon, CircleIcon, ClockIcon, ListChecksIcon, SearchIcon, SparklesIcon } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { DashboardData, Programme } from '../../types/api';
import { Button } from '../../components/ui/Button';
import { Card, Chip, EmptyState, ErrorState, LoadingBlock, PageHeader, ScoreBar } from '../../components/ui/Primitives';

const statusTone = {
  completed: 'success',
  submitted: 'accent',
  under_review: 'accent',
  needs_revision: 'warn',
  in_progress: 'brand',
  not_started: 'neutral'
} as const;

const statusLabel = {
  completed: 'Passed',
  submitted: 'Submitted',
  under_review: 'Under review',
  needs_revision: 'Not passed — revision required',
  in_progress: 'In progress',
  not_started: 'Not started'
} as const;

/**
 * The activity list behind the improvement programme. It reads the same
 * programme record the programme page uses; no activity is invented and
 * every completion still happens on the existing activity screen.
 */
export function Activities() {
  const [program, setProgram] = useState<Programme | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    Promise.all([api.get<{ program: Programme | null }>('/programs/current'), api.get<DashboardData>('/dashboard')])
      .then(([p, d]) => {
        setProgram(p.program);
        setDashboard(d);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const activities = useMemo(() => program?.activities ?? [], [program]);
  const categories = useMemo(
    () => [...new Map(activities.map((activity) => [activity.targetCategory, activity.targetCategoryLabel])).entries()],
    [activities]
  );
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return activities
      .filter((activity) => statusFilter === 'all' || activity.status === statusFilter)
      .filter((activity) => categoryFilter === 'all' || activity.targetCategory === categoryFilter)
      .filter(
        (activity) =>
          !term ||
          activity.title.toLowerCase().includes(term) ||
          activity.instructions.toLowerCase().includes(term) ||
          activity.objectives.some((objective) => objective.toLowerCase().includes(term))
      );
  }, [activities, query, statusFilter, categoryFilter]);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!dashboard) return <LoadingBlock label="Loading your activities…" />;

  const completed = activities.filter((activity) => activity.status === 'completed').length;
  const revising = activities.filter((activity) => activity.status === 'needs_revision').length;

  return (
    <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Strand assistance"
        title="Recommended activities"
        description={
          program
            ? 'The activities chosen for your current plan, in the order they were sequenced. Each one targets a skill the programme identified from your latest assessment.'
            : 'Activities appear here once your improvement programme exists. The programme is built from your latest assessment and the strand you chose.'
        }
        actions={program ? <Button to="/app/program" size="sm" variant="secondary">Open the programme</Button> : undefined}
      />

      {!program ? (
        <div className="mt-6">
          {dashboard.selectedStrand ? (
            <EmptyState
              icon={SparklesIcon}
              title="No activities assigned yet"
              description={`Generate the improvement programme for ${dashboard.selectedStrand.toUpperCase()} and its activities will appear here.`}
              action={<Button to="/app/program">Go to the programme</Button>}
            />
          ) : (
            <EmptyState
              icon={ListChecksIcon}
              title="Choose a strand first"
              description="Programmes — and therefore activities — are built around the strand you choose after reviewing your results."
              action={
                <Button to={dashboard.assessment.latestPre ? '/app/results' : '/app/assessment'}>
                  {dashboard.assessment.latestPre ? 'Review my results' : 'Take the assessment'}
                </Button>
              }
            />
          )}
        </div>
      ) : (
        <>
          <Card className="mt-5 p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-brand">Current programme</p>
                <h2 className="mt-1 text-[16px] font-semibold text-ink">{program.name}</h2>
                <p className="mt-1 text-[12.5px] text-muted">{program.goal}</p>
              </div>
              <div className="text-right">
                <p className="text-[12.5px] tabular-nums text-muted">
                  {completed} of {activities.length} passed
                </p>
                <p className="mt-0.5 text-[11.5px] text-faint">
                  {revising ? `${revising} needs revision` : 'All caught up'}
                </p>
              </div>
            </div>
            <div className="mt-3">
              <ScoreBar percent={program.progress.percent} tone="success" label="Passed programme activities" />
            </div>
            {program.targetCategories.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {program.targetCategories.map((category) => (
                  <Chip key={category.key}>{category.label}</Chip>
                ))}
              </div>
            )}
          </Card>

          {activities.length === 0 ? (
            <div className="mt-5">
              <EmptyState icon={ListChecksIcon} title="This programme has no activities" description="Open the programme page for its current state." />
            </div>
          ) : (
            <>
            <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_170px_190px]">
              <label className="relative block">
                <span className="sr-only">Search activities</span>
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search activities and objectives"
                  className="sp-input w-full rounded-lg py-2 pl-9 pr-3 text-[13px]"
                />
              </label>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="sp-input rounded-lg px-3 py-2 text-[13px]"
              >
                <option value="all">All statuses</option>
                {Object.entries(statusLabel).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="sp-input rounded-lg px-3 py-2 text-[13px]"
              >
                <option value="all">All categories</option>
                {categories.map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            {visible.length === 0 && (
              <p className="mt-4 rounded-md border border-line bg-surface px-3.5 py-3 text-[12.5px] text-muted">No activities match these filters.</p>
            )}
            <ol className="mt-5 space-y-2.5">
              {visible.map((activity) => (
                <li key={activity.id}>
                  <Card className="sp-card-interactive overflow-hidden">
                    <Link to={`/app/program/activities/${activity.id}`} className="block px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {activity.status === 'completed' ? (
                              <CheckCircle2Icon className="h-4 w-4 shrink-0 text-success" aria-hidden />
                            ) : (
                              <CircleIcon className="h-4 w-4 shrink-0 text-faint" aria-hidden />
                            )}
                            <p className="text-[14px] font-semibold text-ink">{activity.title}</p>
                          </div>
                          <p className="mt-1 text-[12px] leading-relaxed text-muted">
                            {activity.targetCategoryLabel} · {activity.type.replace(/_/g, ' ')} · level {activity.difficulty}
                            {activity.strandSlug ? ` · ${activity.strandSlug.toUpperCase()}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[11.5px] text-muted">
                            <ClockIcon className="h-3.5 w-3.5" aria-hidden />
                            {activity.minutes} min
                          </span>
                          {activity.submission?.evaluation &&
                            activity.submission.evaluation.evaluationStatus !== 'failed' &&
                            activity.submission.evaluation.maxScore > 0 && (
                              <Chip tone={activity.status === 'completed' ? 'success' : 'warn'}>
                                {activity.submission.evaluation.classification
                                  ? `${activity.submission.evaluation.classification.replace('_', ' ')} · `
                                  : ''}
                                {activity.submission.evaluation.percent}% ({activity.submission.evaluation.score}/
                                {activity.submission.evaluation.maxScore})
                              </Chip>
                            )}
                          <Chip tone={statusTone[activity.status]}>{statusLabel[activity.status]}</Chip>
                        </div>
                      </div>

                      <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{activity.instructions}</p>
                      {activity.objectives.length > 0 && (
                        <p className="mt-1.5 line-clamp-1 text-[11.5px] text-faint">Objective: {activity.objectives[0]}</p>
                      )}

                      <span className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-brand">
                        {activity.status === 'completed'
                          ? 'Review this activity'
                          : activity.status === 'needs_revision'
                            ? 'Read feedback and revise'
                            : activity.status === 'not_started'
                              ? 'Open activity'
                              : 'Continue'}
                        <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden />
                      </span>
                    </Link>
                  </Card>
                </li>
              ))}
            </ol>
            </>
          )}
        </>
      )}
    </div>
  );
}
