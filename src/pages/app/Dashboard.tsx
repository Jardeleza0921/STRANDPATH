import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  BarChart3Icon,
  ClipboardListIcon,
  CompassIcon,
  GraduationCapIcon,
  MessageCircleIcon,
  SparklesIcon,
  TargetIcon,
  TrendingUpIcon
} from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { DashboardData, NotificationItem } from '../../types/api';
import type { DevelopmentBundle } from '../../development/load';
import { loadDevelopment } from '../../development/load';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { AnnouncementModal } from '../../components/nav/AnnouncementModal';
import {
  Alert,
  Card,
  EmptyState,
  ErrorState,
  LoadingBlock,
  PageHeader,
  ScoreBar,
  Stat,
  Chip
} from '../../components/ui/Primitives';
import { CircularProgress } from '../../components/ui/CircularProgress';
import { BarList, DonutChart } from '../../components/ui/Charts';

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [development, setDevelopment] = useState<DevelopmentBundle | null>(null);
  const [notices, setNotices] = useState<NotificationItem[]>([]);
  const [recentActivity, setRecentActivity] = useState<NotificationItem[]>([]);
  const [announcement, setAnnouncement] = useState<{ id: number; title: string; summary: string; categoryLabel: string; pinned: boolean } | null>(null);
  const [openAnnouncementId, setOpenAnnouncementId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    loadDevelopment()
      .then((bundle) => {
        setData(bundle.dashboard);
        setDevelopment(bundle);
      })
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(load, []);

  useEffect(() => {
    api
      .get<{ notifications: NotificationItem[] }>('/notifications')
      .then((result) => {
        setNotices(result.notifications.filter((item) => !item.readAt).slice(0, 3));
        setRecentActivity(result.notifications.slice(0, 6));
      })
      .catch(() => undefined);
    api
      .get<{ announcements: { id: number; title: string; summary: string; categoryLabel: string; pinned: boolean }[] }>('/announcements')
      .then((result) => setAnnouncement(result.announcements[0] ?? null))
      .catch(() => undefined);
  }, []);

  const markNoticesRead = async () => {
    try {
      await api.post('/notifications/read');
      setNotices([]);
    } catch {
      /* non-critical */
    }
  };

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return <LoadingBlock label="Loading your dashboard…" />;

  const firstName = data.user.name.split(' ')[0];
  const latest = data.assessment.latestPre;
  const topThree = latest?.ranked.slice(0, 3) ?? [];
  const view = development?.view ?? null;

  // Both figures below are counts of records that already exist: the two
  // assessment stages (baseline and follow-up) and the activities in the
  // current programme. Nothing is estimated.
  const assessmentStages = (data.assessment.preSubmitted > 0 ? 1 : 0) + (data.assessment.postSubmitted > 0 ? 1 : 0);
  const assessmentPercent = assessmentStages * 50;
  const inProgress = data.assessment.inProgress;
  const programme = data.program;
  const programmeScores = programme?.scores ?? null;
  const activities = programme?.activities ?? [];
  const reviseActivity = activities.find((activity) => activity.status === 'needs_revision');
  const openActivity =
    activities.find((activity) => activity.status === 'in_progress') ??
    activities.find((activity) => activity.status === 'not_started');
  const nextActions: { label: string; detail: string; to: string }[] = [];
  if (inProgress) {
    nextActions.push({
      label: 'Continue your assessment',
      detail: 'Your saved answers are waiting.',
      to: `/app/assessment/${inProgress.id}/q/1`
    });
  }
  if (reviseActivity) {
    nextActions.push({
      label: `Revise: ${reviseActivity.title}`,
      detail: 'Read the feedback and resubmit your work.',
      to: `/app/program/activities/${reviseActivity.id}`
    });
  }
  if (openActivity) {
    nextActions.push({
      label: `${openActivity.status === 'in_progress' ? 'Continue' : 'Start'}: ${openActivity.title}`,
      detail: `${openActivity.targetCategoryLabel} · ${openActivity.minutes} min`,
      to: `/app/program/activities/${openActivity.id}`
    });
  }
  if (!latest) {
    nextActions.push({ label: 'Take the pre-assessment', detail: 'Your baseline unlocks results and a programme.', to: '/app/assessment' });
  } else if (!data.selectedStrand) {
    nextActions.push({ label: 'Review results and choose a strand', detail: 'Your choice builds a preparation programme.', to: '/app/results' });
  }
  if (data.reassessment?.due && !data.reassessment.completed) {
    nextActions.push({ label: 'Take the follow-up assessment', detail: 'Compare your answers with your baseline. It is optional.', to: '/app/post-assessment' });
  }
  if (!reviseActivity && !openActivity && programme?.status === 'completed') {
    nextActions.push({ label: 'Explore careers and curriculum', detail: 'Look at career records and SHS clusters.', to: '/app/careers' });
  }
  const keyActions = nextActions.slice(0, 4);
  const assessmentCaption =
    inProgress && inProgress.total
      ? `Current attempt ${inProgress.answeredCount ?? 0} of ${inProgress.total} answered`
      : 'Baseline and follow-up';

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow={data.profile?.gradeLevel ? `${data.profile.gradeLevel} · ${data.profile.school ?? 'StrandPath'}` : undefined}
        title={`Welcome back, ${firstName}.`}
        description="See where your strand journey stands, what you have improved, and the next thing worth doing. Everything here is built only from assessments and activities you have actually completed."
        actions={
          <Button to={latest ? '/app/results' : '/app/assessment'} size="sm">
            {latest ? 'View latest results' : 'Start assessment'}
            <ArrowRightIcon className="h-4 w-4" aria-hidden />
          </Button>
        }
      />

      <Card className="mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={data.user.name} src={data.profile?.avatarData ?? null} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">Student overview</p>
            <h2 className="mt-0.5 text-[18px] font-semibold tracking-[-0.01em] text-ink">Welcome, {data.user.name}.</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              {[data.profile?.gradeLevel, data.profile?.school ?? data.profile?.city].filter(Boolean).join(' · ') ||
                'Grade and school are not set yet.'}{' '}
              {programme
                ? `Your ${programme.strandSlug.toUpperCase()} programme has ${programme.progress.completed} of ${programme.progress.total} activities approved.`
                : latest
                  ? 'Your baseline is recorded. Choose a strand to build your programme.'
                  : 'Start with the pre-assessment to record your baseline.'}
            </p>
          </div>
          <Button to="/app/profile" variant="secondary" size="sm">View profile</Button>
        </div>
      </Card>

      {data.stage && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-3">
          <p className="text-[12.5px] text-ink">
            <span className="font-semibold text-brand-dark">{data.stage.stage}</span> · {data.stage.purpose}
          </p>
          <Link to="/app/academics" className="text-[12px] font-medium text-brand hover:text-brand-dark">
            Open academic growth →
          </Link>
        </div>
      )}

      {announcement && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setOpenAnnouncementId(announcement.id)}
            className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-left transition-colors hover:border-brand"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-brand-dark">
                {announcement.pinned ? 'Pinned announcement' : 'Latest announcement'} · {announcement.categoryLabel}
              </span>
              <span className="mt-0.5 block truncate text-[13px] font-medium text-ink">{announcement.title}</span>
              <span className="mt-0.5 line-clamp-1 block text-[12px] text-muted">{announcement.summary}</span>
            </span>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-faint" aria-hidden />
          </button>
        </div>
      )}
      <AnnouncementModal announcementId={openAnnouncementId} onClose={() => setOpenAnnouncementId(null)} />

      {notices.length > 0 && (
        <div className="mt-6">
          <div className="rounded-lg border border-brand-edge bg-brand-soft px-4 py-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-brand-dark">Notices for you</p>
              <button type="button" onClick={markNoticesRead} className="text-[11.5px] font-medium text-brand-dark underline-offset-2 hover:underline">
                Mark all as read
              </button>
            </div>
            <ul className="mt-2 space-y-1.5">
              {notices.map((notice) => (
                <li key={notice.id} className="text-[12.5px] leading-relaxed text-brand-dark">
                  <strong className="font-semibold">{notice.title}.</strong> {notice.body}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-[14px] font-semibold text-ink">What needs attention</h2>
          {keyActions.length === 0 ? (
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">Nothing is waiting right now. Explore the career directory or curriculum for your next idea.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {keyActions.map((action) => (
                <li key={action.to + action.label}>
                  <Link to={action.to} className="group block rounded-md border border-line bg-canvas px-3 py-2.5 transition-colors hover:border-brand">
                    <span className="block text-[12.5px] font-medium text-ink group-hover:text-brand-dark">{action.label}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">{action.detail}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-ink">Learning overview</h2>
            <Link to="/app/program" className="text-[11.5px] font-medium text-brand hover:underline">Programme</Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-md border border-line bg-canvas px-3 py-2">
              <p className="text-[17px] font-semibold tabular-nums leading-none text-ink">{programme?.progress.completed ?? 0}/{programme?.progress.total ?? 0}</p>
              <p className="mt-1 text-[11px] text-muted">Activities approved</p>
            </div>
            <div className="rounded-md border border-line bg-canvas px-3 py-2">
              <p className="text-[17px] font-semibold tabular-nums leading-none text-ink">{programme?.progress.awaitingReview ?? 0}</p>
              <p className="mt-1 text-[11px] text-muted">Awaiting check</p>
            </div>
            <div className="rounded-md border border-line bg-canvas px-3 py-2">
              <p className="text-[17px] font-semibold tabular-nums leading-none text-ink">
                {programmeScores?.averagePercent !== null && programmeScores?.averagePercent !== undefined ? `${programmeScores.averagePercent}%` : '—'}
              </p>
              <p className="mt-1 text-[11px] text-muted">Average activity score</p>
            </div>
            <div className="rounded-md border border-line bg-canvas px-3 py-2">
              <p className="text-[17px] font-semibold tabular-nums leading-none text-ink">{programmeScores?.evaluated ?? 0}</p>
              <p className="mt-1 text-[11px] text-muted">Evaluated activities</p>
            </div>
          </div>
          {programmeScores && programmeScores.strengths.length > 0 && (
            <p className="mt-3 text-[12px] leading-relaxed text-ink">
              <span className="font-semibold">Strengths shown:</span> {programmeScores.strengths.slice(0, 2).map((item) => item.label).join('; ')}.
            </p>
          )}
          {programmeScores && programmeScores.needsImprovement.length > 0 && (
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              <span className="font-medium text-ink">To practise:</span> {programmeScores.needsImprovement.slice(0, 2).map((item) => item.label).join('; ')}.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-ink">Recent activity</h2>
            <Link to="/app/notifications" className="text-[11.5px] font-medium text-brand hover:underline">All</Link>
          </div>
          {recentActivity.length === 0 ? (
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">Your assessment and activity updates appear here.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {recentActivity.slice(0, 4).map((item) => (
                <li key={item.id} className="border-b border-line/70 pb-2 last:border-0 last:pb-0">
                  <p className="text-[12px] font-medium leading-snug text-ink">{item.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11.5px] text-muted">{item.body}</p>
                  <p className="mt-0.5 text-[10.5px] text-faint">{formatDate(item.createdAt, true)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {inProgress && (
        <div className="mt-6">
          <Alert tone="info" title="You have an assessment in progress">
            Started {formatDate(inProgress.startedAt, true)}. Your saved answers will be waiting when you return.{' '}
            <Link to={`/app/assessment/${inProgress.id}/q/1`} className="font-semibold underline">
              Continue it now
            </Link>
            .
          </Alert>
        </div>
      )}

      {data.reassessment?.due && (
        <div className="mt-4">
          <Alert tone="warn" title="A follow-up assessment is recommended">
            Your programme started on {formatDate(data.program?.createdAt)}. A post-assessment now would show whether
            anything has changed. It is optional — you decide when you are ready.{' '}
            <Link to="/app/post-assessment" className="font-semibold underline">
              See the follow-up assessment
            </Link>
            .
          </Alert>
        </div>
      )}

      {/* Standing: four real progress measurements, then the single next step. */}
      <section className="mt-6" aria-labelledby="standing-heading">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="sp-eyebrow">Your standing</p>
              <h2 id="standing-heading" className="mt-1.5 text-[19px] font-semibold tracking-[-0.015em] text-ink">
                {view
                  ? `${view.pathway.code} · ${view.stage.name}`
                  : latest
                    ? 'Baseline recorded — choose a strand to build a pathway'
                    : 'Nothing recorded yet — start with the pre-assessment'}
              </h2>
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
                {view
                  ? latest && latest.ranked[0] && latest.ranked[0].slug !== view.selectedStrand
                    ? `Your assessment ranks ${latest.ranked[0].code} highest, and you chose ${view.pathway.code}. The pathway is built around your choice, starting from your current evidence.`
                    : `You are developing toward ${view.pathway.code}, the strand you chose. Stages are completed by evidence, not by time spent.`
                  : 'These rings fill as you record real work: a baseline assessment, a chosen strand, a programme and completed activities.'}
              </p>
            </div>
            <Button to={view ? '/app/development' : latest ? '/app/results' : '/app/assessment'} size="sm" variant="secondary">
              {view ? 'Open my journey' : latest ? 'Review results' : 'Start assessment'}
              <ArrowRightIcon className="h-4 w-4" aria-hidden />
            </Button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 border-t border-line pt-5 lg:grid-cols-4">
            <CircularProgress
              percent={assessmentPercent}
              value={`${assessmentStages}/2`}
              label="Assessment path"
              caption={assessmentCaption}
            />

            {data.program ? (
              <CircularProgress
                percent={data.program.progress.percent}
                value={`${data.program.progress.completed}/${data.program.progress.total}`}
                tone="success"
                label="Improvement programme"
                caption="Approved activities in your current plan"
              />
            ) : (
              <StandingEmpty
                title="No programme yet"
                body="Built from your results after you choose a strand."
                to="/app/program"
                action="See how plans work"
              />
            )}

            {view ? (
              <CircularProgress
                percent={view.progressPercent}
                label="Pathway evidence"
                tone="brand"
                caption={`Assessment evidence plus completed checkpoints`}
              />
            ) : (
              <StandingEmpty
                title="No pathway yet"
                body="Choose a strand to turn evidence into a staged plan."
                to="/app/development"
                action="Open development"
              />
            )}

            {view ? (
              <CircularProgress
                percent={view.currentReadiness}
                label="Current readiness"
                tone="accent"
                caption={`Match between today's answers and ${view.pathway.code}`}
              />
            ) : (
              <StandingEmpty
                title="No readiness score"
                body="Readiness appears after your first submitted assessment."
                to="/app/assessment"
                action="Take the assessment"
              />
            )}
          </div>

          {view && view.skillsToImprove.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">Still developing</p>
              <ul className="mt-2 grid gap-x-5 gap-y-2 sm:grid-cols-3">
                {view.skillsToImprove.slice(0, 3).map((skill) => (
                  <li key={skill.key}>
                    <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                      <span className="text-ink">{skill.label}</span>
                      <span className="tabular-nums text-muted">
                        {skill.percent}% / {skill.target}%
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <ScoreBar percent={skill.percent} tone="muted" label={skill.label} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {view?.nextAction && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand-edge bg-brand-soft px-4 py-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-brand-dark">Do this next</p>
                <p className="mt-0.5 text-[13.5px] font-medium text-ink">{view.nextAction.label}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{view.nextAction.detail}</p>
              </div>
              <Button to={view.nextAction.to} size="sm">
                Open
                <ArrowRightIcon className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          )}
        </Card>
      </section>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Assessments completed" value={data.assessment.preSubmitted + data.assessment.postSubmitted} note={`${data.assessment.preSubmitted} pre · ${data.assessment.postSubmitted} post`} />
        <Stat
          label="Strand selected"
          value={data.selectedStrand ? data.selectedStrand.toUpperCase() : '—'}
          note={
            data.selectedStrand
              ? latest?.ranked[0]
                ? `Assessment top match: ${latest.ranked[0].code}`
                : 'Your choice, changeable any time'
              : 'Choose after reviewing results'
          }
        />
        <Stat label="Activities recorded" value={view?.completedActivities ?? data.program?.progress.completed ?? 0} note="Recorded from your reflections" />
        <Stat label="Support requests" value={data.openTickets} note="Open or in review" />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUpIcon className="h-4 w-4 text-brand" aria-hidden />
              <h2 className="text-[14px] font-semibold text-ink">Academic snapshot</h2>
            </div>
            <Link to="/app/academics" className="text-[11.5px] font-medium text-brand hover:underline">Open</Link>
          </div>
          {data.academics?.hasData ? (
            <>
              <p className="mt-3 text-[26px] font-semibold tabular-nums text-ink">{data.academics.overall}%</p>
              <p className="text-[12px] text-muted">Average across {data.academics.recordCount} record(s)</p>
              <p className="mt-2 text-[12px] leading-relaxed text-ink">
                {data.academics.strongest ? `Strongest: ${data.academics.strongest.subject}.` : ''}{' '}
                {data.academics.trend !== null ? `Change across years: ${data.academics.trend > 0 ? '+' : ''}${data.academics.trend} points.` : ''}
              </p>
            </>
          ) : (
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
              Add a subject grade to see your private subject averages, trends and growth timeline.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCapIcon className="h-4 w-4 text-brand" aria-hidden />
              <h2 className="text-[14px] font-semibold text-ink">Completion</h2>
            </div>
            <Link to="/app/certificates" className="text-[11.5px] font-medium text-brand hover:underline">Certificates</Link>
          </div>
          <p className="mt-3 text-[26px] font-semibold tabular-nums text-ink">{data.completion?.percent ?? 0}%</p>
          <p className="text-[12px] text-muted">of your STRANDPATH requirements</p>
          <div className="mt-2 space-y-1.5">
            {(data.completion?.checklist ?? []).map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className={item.complete ? 'text-ink' : 'text-muted'}>{item.label}</span>
                <span className="tabular-nums text-faint">{Math.min(item.current, item.required)}/{item.required}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SparklesIcon className="h-4 w-4 text-brand" aria-hidden />
              <h2 className="text-[14px] font-semibold text-ink">Recent achievements</h2>
            </div>
            <Link to="/app/achievements" className="text-[11.5px] font-medium text-brand hover:underline">All</Link>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink">
            {data.certificates && data.certificates.length > 0
              ? `${data.certificates.length} certificate(s) issued.`
              : 'No certificate yet. Keep going with your improvement activities.'}
          </p>
          <p className="mt-1 text-[12px] text-muted">
            {(data.growth ?? []).filter((stage) => stage.status === 'recorded').length} of 4 grade stages have records.
          </p>
          <Link to="/app/achievements" className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-brand hover:text-brand-dark">
            See my achievements →
          </Link>
        </Card>
      </div>

      {latest && (
        <section className="mt-6 grid gap-4 lg:grid-cols-2" aria-label="Progress charts">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink">Activity progress</h2>
              <Link to="/app/program" className="text-[11.5px] font-medium text-brand hover:underline">
                Open programme
              </Link>
            </div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Counts of the activities in your current programme. Nothing is estimated.
            </p>
            {data.program && data.program.progress.hasActivities ? (
              <DonutChart
                data={[
                  { label: 'Completed', value: data.program.progress.completed, tone: 'success' as const },
                  { label: 'In progress', value: data.program.progress.inProgress, tone: 'brand' as const },
                  {
                    label: 'Needs revision',
                    value: data.program.progress.needsRevision,
                    tone: 'warn' as const
                  },
                  {
                    label: 'Not started',
                    value: Math.max(
                      0,
                      data.program.progress.total -
                        data.program.progress.completed -
                        data.program.progress.inProgress -
                        data.program.progress.needsRevision
                    ),
                    tone: 'muted' as const
                  }
                ]}
                centerLabel="activities"
                centerValue={data.program.progress.total}
                size={160}
              />
            ) : (
              <p className="mt-4 rounded-lg border border-dashed border-line bg-surface2/30 px-4 py-6 text-center text-[12.5px] leading-relaxed text-muted">
                No activities are assigned yet. Generate a programme from your results to start this chart.
              </p>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-[15px] font-semibold text-ink">Alignment across all seven strands</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Your latest assessment scores, out of 100. A high score describes a closer match with your answers,
              not a measure of ability.
            </p>
            <BarList
              data={latest.ranked.map((strand) => ({
                label: `${strand.code}`,
                value: Math.round(strand.score * 10) / 10,
                tone: strand.rank === 1 ? ('brand' as const) : ('muted' as const)
              }))}
              max={100}
              unit="of 100"
            />
          </Card>
        </section>
      )}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          {latest ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-ink">Your latest guidance</h2>
                  <p className="mt-1 text-[13px] text-muted">
                    {latest.type === 'post' ? 'Post-assessment' : 'Pre-assessment'} · {formatDate(latest.submittedAt)} ·
                    questionnaire v{latest.questionnaireVersion ?? '—'}
                  </p>
                </div>
                <Chip tone="brand">Algorithm {latest.algorithmVersion}</Chip>
              </div>

              <ol className="mt-5 space-y-4">
                {topThree.map((strand) => (
                  <li key={strand.slug}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[14px] font-medium text-ink">
                        <span className="mr-2 text-faint">#{strand.rank}</span>
                        {strand.code}
                      </p>
                      <p className="text-[13px] tabular-nums text-muted">
                        {strand.score.toFixed(1)} on the alignment index
                      </p>
                    </div>
                    <div className="mt-1.5">
                      <ScoreBar percent={strand.score} label={`${strand.code} alignment ${strand.score.toFixed(1)}`} />
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
                <Button to="/app/results" size="sm">
                  Full results and explanations
                </Button>
                <Button to="/app/strands/compare" variant="secondary" size="sm">
                  Compare strands
                </Button>
                <Button to="/app/history" variant="secondary" size="sm">
                  Assessment history
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              icon={ClipboardListIcon}
              title="No completed assessment yet"
              description="The pre-assessment asks about interests, strengths, and how you prefer to work — there are no right answers, and nothing is timed."
              action={
                <Button to="/app/assessment">
                  Start the assessment
                  <ArrowRightIcon className="h-4 w-4" aria-hidden />
                </Button>
              }
            />
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <TargetIcon className="h-4 w-4 text-brand" aria-hidden />
              <h2 className="text-[15px] font-semibold text-ink">Your strand choice</h2>
            </div>
            {data.selectedStrand ? (
              <>
                <p className="mt-3 text-[26px] font-semibold tracking-[-0.02em] text-ink">{data.selectedStrand.toUpperCase()}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Selecting a strand never locks you in. You can change it after any assessment, and STRANDPATH will
                  rebuild your preparation programme around the new choice.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button to="/app/program" size="sm" variant="secondary">
                    Open programme
                  </Button>
                  {data.program && (
                    <Button to={`/app/strands/${data.program.strandSlug}`} size="sm" variant="ghost">
                      Strand details
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  You have not chosen a strand yet. Review your results, explore alternatives, and choose when you are
                  ready.
                </p>
                <div className="mt-4">
                  <Button to={latest ? '/app/results' : '/app/strands'} size="sm" variant="secondary">
                    {latest ? 'Choose a strand' : 'Explore strands'}
                  </Button>
                </div>
              </>
            )}
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2">
              <SparklesIcon className="h-4 w-4 text-brand" aria-hidden />
              <h2 className="text-[15px] font-semibold text-ink">Improvement programme</h2>
            </div>
            {data.program ? (
              <>
                <p className="mt-3 text-[14px] font-medium text-ink">{data.program.name}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{data.program.goal}</p>
                <div className="mt-3">
                  <ScoreBar percent={data.program.progress.percent} tone="success" label="Approved programme activities" />
                </div>
                <p className="mt-2 text-[12px] text-muted">
                  {data.program.progress.completed} of {data.program.progress.total} activities approved
                  {data.program.progress.needsRevision > 0 ? ` · ${data.program.progress.needsRevision} needs revision` : ''}
                </p>
                <div className="mt-3">
                  <Button to="/app/program" size="sm" variant="secondary">
                    Continue programme
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  Programmes are generated from your assessment results and your chosen strand, with activities aimed at
                  the areas that scored lower.
                </p>
                <div className="mt-3">
                  <Button to="/app/program" size="sm" variant="secondary">
                    {data.selectedStrand ? 'Generate my programme' : 'See how programmes work'}
                  </Button>
                </div>
              </>
            )}
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2">
              <MessageCircleIcon className="h-4 w-4 text-brand" aria-hidden />
              <h2 className="text-[15px] font-semibold text-ink">Guidance and help</h2>
            </div>
            <div className="mt-3 space-y-2 text-[13px]">
              <Link to="/app/guidance" className="flex items-center justify-between rounded-md border border-line px-3 py-2 hover:border-brand">
                <span className="text-ink">Guidance assistant</span>
                <ArrowRightIcon className="h-3.5 w-3.5 text-faint" aria-hidden />
              </Link>
              <Link to="/app/support" className="flex items-center justify-between rounded-md border border-line px-3 py-2 hover:border-brand">
                <span className="text-ink">Get help and support requests</span>
                <ArrowRightIcon className="h-3.5 w-3.5 text-faint" aria-hidden />
              </Link>
              <Link to="/app/development" className="flex items-center justify-between rounded-md border border-line px-3 py-2 hover:border-brand">
                <span className="text-ink">My development journey and roadmap</span>
                <ArrowRightIcon className="h-3.5 w-3.5 text-faint" aria-hidden />
              </Link>
              <Link to="/app/progress" className="flex items-center justify-between rounded-md border border-line px-3 py-2 hover:border-brand">
                <span className="text-ink">Progress and reassessment</span>
                <BarChart3Icon className="h-3.5 w-3.5 text-faint" aria-hidden />
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {latest?.type === 'pre' && data.assessment.latestPost && (
        <div className="mt-6">
          <Alert tone="success" title="You have completed a follow-up assessment">
            Compare it with your baseline on the{' '}
            <Link to={`/app/results/${data.assessment.latestPost.id}`} className="font-semibold underline">
              post-assessment results
            </Link>
            .
          </Alert>
        </div>
      )}
    </div>
  );
}

/** A neutral placeholder that keeps the four-ring row aligned. */
function StandingEmpty({
  title,
  body,
  to,
  action
}: {
  title: string;
  body: string;
  to: string;
  action: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line px-4 py-6 text-center">
      <CompassIcon className="h-5 w-5 text-faint" aria-hidden />
      <p className="mt-2 text-[12.5px] font-medium text-ink">{title}</p>
      <p className="mt-1 max-w-[168px] text-[11px] leading-snug text-muted">{body}</p>
      <Link to={to} className="mt-2.5 text-[11.5px] font-semibold text-brand hover:text-brand-dark">
        {action}
      </Link>
    </div>
  );
}
