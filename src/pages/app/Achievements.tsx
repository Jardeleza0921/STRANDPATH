import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AwardIcon, GraduationCapIcon, StarIcon, TargetIcon, TrendingUpIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import type { DashboardData } from '../../types/api';
import { Card, ErrorState, LoadingBlock, PageHeader, Stat } from '../../components/ui/Primitives';

interface ProgressResponse {
  completedActivities: { title: string; category: string; completedAt: string | null }[];
  summary: { assessments: number; activitiesCompleted: number; programsCompleted: number };
}

export function Achievements() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.get<DashboardData>('/dashboard'), api.get<ProgressResponse>('/progress')])
      .then(([dashboard, activityProgress]) => {
        setData(dashboard);
        setProgress(activityProgress);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!data || !progress) return <LoadingBlock label="Loading your achievements…" />;

  const records = data.academicRecords?.length ?? 0;
  const assessments = data.assessment.preSubmitted + data.assessment.postSubmitted;
  const certificates = data.certificates ?? [];
  const completion = data.completion;

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Private to you"
        title="My achievements"
        description="Milestones calculated from records you actually created. Nothing here is awarded by an administrator, and nobody else can view this page."
      />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Assessments completed" value={assessments} note={`${data.assessment.preSubmitted} baseline · ${data.assessment.postSubmitted} follow-up`} />
        <Stat label="Activities passed" value={progress.summary.activitiesCompleted} note="Work that passed the rubric check" />
        <Stat label="Academic records" value={records} note="Self-reported subject grades" />
        <Stat label="Certificates" value={certificates.filter((row) => row.status === 'valid').length} note={completion ? `${completion.percent}% of requirements` : 'See requirements'} />
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <TargetIcon className="h-4 w-4 text-brand" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">Completion requirements</h2>
          </div>
          {completion ? (
            <ul className="mt-4 space-y-3">
              {completion.checklist.map((item) => (
                <li key={item.key}>
                  <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                    <span className={item.complete ? 'text-ink' : 'text-muted'}>{item.label}</span>
                    <span className="tabular-nums text-muted">{Math.min(item.current, item.required)} / {item.required}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas">
                    <div
                      className={`h-full rounded-full ${item.complete ? 'bg-success' : 'bg-brand'}`}
                      style={{ width: `${item.required ? Math.min(100, (item.current / item.required) * 100) : 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[13px] text-muted">Completion requirements are not available yet.</p>
          )}
          <Link to="/app/certificates" className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand hover:text-brand-dark">
            <GraduationCapIcon className="h-4 w-4" aria-hidden /> Open my certificates
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <AwardIcon className="h-4 w-4 text-brand" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">Recent passed activities</h2>
          </div>
          {progress.completedActivities.length === 0 ? (
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Passed improvement activities appear here once they meet the activity rubric. Open the{' '}
              <Link to="/app/program" className="font-medium text-brand hover:underline">Improvement Program</Link> to start one.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {progress.completedActivities.slice(0, 6).map((activity, index) => (
                <li key={`${activity.title}-${index}`} className="flex items-start justify-between gap-3 rounded-md border border-line px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-ink">{activity.title}</p>
                    <p className="text-[11px] text-muted">{activity.category}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-faint">{formatDate(activity.completedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <div className="flex items-center gap-2">
          <TrendingUpIcon className="h-4 w-4 text-brand" aria-hidden />
          <h2 className="text-[15px] font-semibold text-ink">Growth across Grades 6–9</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(data.growth ?? []).map((stage) => (
            <div key={stage.gradeLevel} className={`rounded-md border px-3.5 py-3 ${stage.status === 'recorded' ? 'border-brand-edge bg-brand-soft/40' : 'border-line'}`}>
              <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand-dark">{stage.gradeLevel}</p>
              <p className="mt-1 text-[13px] font-medium text-ink">{stage.stage}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                {stage.academicAverage === null ? 'No academic records yet.' : `Academic average ${stage.academicAverage}%.`}
              </p>
              <p className="mt-1 text-[11px] text-faint">{stage.activities} passed activity record{stage.activities === 1 ? '' : 's'}</p>
            </div>
          ))}
        </div>
      </Card>

      {certificates.length > 0 && (
        <Card className="mt-6 p-5">
          <div className="flex items-center gap-2">
            <StarIcon className="h-4 w-4 text-brand" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">Certificates</h2>
          </div>
          <ul className="mt-3 space-y-2">
            {certificates.map((certificate) => (
              <li key={certificate.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
                <span className="text-[12.5px] text-ink">{certificate.title}</span>
                <span className="text-[11px] text-muted">{certificate.code} · issued {formatDate(certificate.issuedAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
