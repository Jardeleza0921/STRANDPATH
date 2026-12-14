import React, { useEffect, useState } from 'react';
import { ShieldCheckIcon } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { Alert, Card, ErrorState, LoadingBlock, PageHeader, Stat } from '../../components/ui/Primitives';
import { CircularProgress } from '../../components/ui/CircularProgress';
import { BarList, ChartEmpty, ComparisonBars, DonutChart, TrendChart } from '../../components/ui/Charts';

/** "2026-03" becomes "Mar 2026" for the axis label. */
function monthLabel(month: string) {
  const [year, index] = month.split('-');
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const name = names[Number(index) - 1];
  return name ? `${name} ${year.slice(2)}` : month;
}

interface Analytics {
  students: number;
  assessments: { pre: number; post: number };
  completionRate: number;
  recommendationDistribution: Record<string, number>;
  selectionDistribution: Record<string, number>;
  programs: { status: string; n: number }[];
  activities: { status: string; n: number }[];
  activityCompletionRate: number;
  reassessmentRate: number;
  categoryAverages?: { key: string; label: string; percent: number }[];
  postComparison?: { key: string; label: string; before: number; after: number; delta: number }[];
  engagement?: { assessed: number; reassessed: number; withProgram: number; activePractice: number };
  timeline?: { month: string; pre: number; post: number }[];
  activeUsers?: { daily: number; weekly: number; monthly: number };
  schools?: { total: number; rows: { school: string; students: number | null; assessments: number | null }[] };
  gradeEngagement?: { gradeLevel: string; students: number | null; assessed: number | null }[];
  feedback?: { total: number; average: number | null; distribution: { rating: number; count: number }[] };
  certificates?: { total: number; active: number };
  technical?: { outcome: string; count: number; averageLatencyMs: number | null }[];
  privacy?: { minimumCohort: number; note: string };
}

export function AdminAnalytics() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Analytics>('/admin/analytics')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!data) return <LoadingBlock label="Calculating aggregate analytics…" />;

  const recommendationTotal = Object.values(data.recommendationDistribution).reduce((a, b) => a + b, 0);
  const selectionTotal = Object.values(data.selectionDistribution).reduce((a, b) => a + b, 0);
  const programmeTotal = data.programs.reduce((sum, row) => sum + row.n, 0);
  const activityTotal = data.activities.reduce((sum, row) => sum + row.n, 0);
  const minimum = data.privacy?.minimumCohort ?? 10;

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Aggregate reports"
        title="Engagement and system effectiveness"
        description="Participation, completion and change, calculated from stored records. Only aggregate counts appear here — never a name, email, individual answer, submission or certificate owner."
      />

      {data.privacy && (
        <div className="mt-5">
          <Alert tone="info" title="Privacy thresholds applied">
            {data.privacy.note} School and grade groups smaller than {minimum} are shown as hidden rather than as a precise number.
          </Alert>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Registered students" value={data.students} />
        <Stat label="Monthly active users" value={data.activeUsers?.monthly ?? 0} note={`${data.activeUsers?.weekly ?? 0} weekly · ${data.activeUsers?.daily ?? 0} daily`} />
        <Stat label="Pre-assessment submissions" value={data.assessments.pre} note={`${data.completionRate}% of registered students`} />
        <Stat label="Follow-up submissions" value={data.assessments.post} note={`${data.reassessmentRate}% of pre-assessment submissions`} />
      </div>

      <Card className="mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">Completion at a glance</h2>
          <p className="text-[12px] text-muted">Each ring is a real ratio of stored records.</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
          <CircularProgress percent={data.completionRate} label="Assessment completion" caption="Students with a submitted pre-assessment" />
          <CircularProgress percent={data.reassessmentRate} tone="success" label="Follow-up rate" caption="Follow-up submissions per pre-assessment submission" />
          <CircularProgress
            percent={data.activityCompletionRate}
            tone="accent"
            label="Activity completion"
            caption={`${activityTotal} programme activities assigned`}
          />
          <CircularProgress
            percent={programmeTotal ? Math.round(((data.programs.find((row) => row.status === 'completed')?.n ?? 0) / programmeTotal) * 100) : 0}
            label="Programmes finished"
            caption={`${data.programs.find((row) => row.status === 'completed')?.n ?? 0} of ${programmeTotal} programmes`}
          />
        </div>
      </Card>

      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">Submissions over time</h2>
          <p className="text-[11.5px] text-muted">Counts of submitted assessments per month. Months without records are not drawn.</p>
        </div>
        {(data.timeline?.length ?? 0) >= 2 ? (
          <TrendChart
            series={[
              { key: 'pre', label: 'Pre-assessment', tone: 'brand' },
              { key: 'post', label: 'Follow-up', tone: 'success' }
            ]}
            points={(data.timeline ?? []).map((row) => ({
              label: monthLabel(row.month),
              values: { pre: row.pre, post: row.post }
            }))}
            max={Math.max(1, ...(data.timeline ?? []).map((row) => Math.max(row.pre, row.post)))}
            unit="submissions"
            height={220}
          />
        ) : (
          <ChartEmpty>
            Two recorded months are needed to draw this trend. The chart stays empty until the second month has
            submissions.
          </ChartEmpty>
        )}
      </Card>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Top recommendation distribution</h2>
          <p className="mt-1 text-[11.5px] text-muted">Based on each student's most recent pre-assessment.</p>
          <DonutChart
            data={Object.entries(data.recommendationDistribution)
              .sort((a, b) => b[1] - a[1])
              .map(([code, count], index) => ({
                label: code,
                value: count,
                tone: (['brand', 'success', 'accent', 'warn', 'muted'] as const)[index % 5]
              }))}
            centerLabel="assessed"
            centerValue={recommendationTotal}
            size={168}
          />
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Student-selected strands</h2>
          <p className="mt-1 text-[11.5px] text-muted">The choice is the student's; a mismatch with the top recommendation is not an error.</p>
          <BarList
            data={Object.entries(data.selectionDistribution)
              .sort((a, b) => b[1] - a[1])
              .map(([code, count]) => ({
                label: code.toUpperCase(),
                value: count,
                tone: 'success' as const,
                note: selectionTotal ? `(${Math.round((count / selectionTotal) * 100)}%)` : undefined
              }))}
            max={Math.max(1, selectionTotal)}
            unit="students"
          />
        </Card>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Development areas across students</h2>
          <p className="mt-1 text-[11.5px] text-muted">Mean percentage per dimension across each student's latest pre-assessment.</p>
          {data.categoryAverages?.length ? (
            <div className="mt-4">
              <BarList
                data={data.categoryAverages.map((row) => ({ label: row.label, value: row.percent, tone: 'brand' as const }))}
                max={100}
                unit="%"
              />
            </div>
          ) : (
            <ChartEmpty>No submitted assessments yet.</ChartEmpty>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Baseline to follow-up</h2>
          <p className="mt-1 text-[11.5px] text-muted">Paired dimension percentages for students with both a pre- and post-assessment.</p>
          {data.postComparison?.length ? (
            <div className="mt-4">
              <ComparisonBars
                data={data.postComparison.map((row) => ({
                  label: row.label,
                  before: row.before,
                  after: row.after,
                  delta: row.delta
                }))}
              />
            </div>
          ) : (
            <ChartEmpty>No student has completed both a pre- and post-assessment yet.</ChartEmpty>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">School adoption</h2>
          <p className="mt-1 text-[11.5px] text-muted">
            {data.schools?.total ?? 0} participating school(s). Counts below {minimum} students are hidden.
          </p>
          {(data.schools?.rows.length ?? 0) === 0 ? (
            <p className="mt-4 text-[13px] text-muted">No school has been named on a student profile yet.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {data.schools?.rows.map((row) => (
                <li key={row.school} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 text-[12.5px] last:border-0">
                  <span className="text-ink">{row.school}</span>
                  <span className="text-muted">
                    {row.students === null ? 'Students hidden' : `${row.students} students`} ·{' '}
                    {row.assessments === null ? 'Assessments hidden' : `${row.assessments} assessments`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Engagement by grade</h2>
          <p className="mt-1 text-[11.5px] text-muted">Groups below {minimum} students are hidden rather than shown precisely.</p>
          <ul className="mt-4 space-y-2">
            {(data.gradeEngagement ?? []).map((row) => (
              <li key={row.gradeLevel} className="flex items-center justify-between gap-2 border-b border-line pb-2 text-[12.5px] last:border-0">
                <span className="text-ink">{row.gradeLevel}</span>
                <span className="text-muted">
                  {row.students === null ? 'Hidden (small group)' : `${row.assessed ?? 0} of ${row.students} assessed`}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Completion and certificates</h2>
          <p className="mt-3 text-[26px] font-semibold tabular-nums text-ink">{data.certificates?.total ?? 0}</p>
          <p className="text-[12px] text-muted">Certificates generated · {data.certificates?.active ?? 0} currently valid</p>
          <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
            Aggregate totals only. Certificate owners and individual certificate records are never shown.
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Anonymous satisfaction</h2>
          <p className="mt-3 text-[26px] font-semibold tabular-nums text-ink">
            {data.feedback?.average === null || data.feedback?.average === undefined ? '—' : `${data.feedback.average} / 5`}
          </p>
          <p className="text-[12px] text-muted">{data.feedback?.total ?? 0} anonymous rating(s)</p>
          <div className="mt-3">
            <BarList
              data={[...(data.feedback?.distribution ?? [])].reverse().map((row) => ({
                label: `${row.rating}★`,
                value: row.count,
                tone: 'accent' as const
              }))}
              max={Math.max(1, ...(data.feedback?.distribution ?? []).map((row) => row.count))}
              unit="responses"
            />
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <ShieldCheckIcon className="h-4 w-4 text-brand" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">AI and technical health</h2>
          </div>
          {(data.technical?.length ?? 0) === 0 ? (
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              No technical events recorded. Only event type, outcome and latency are logged — never student answers, prompts or reports.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-[12.5px]">
              {data.technical?.map((row) => (
                <li key={row.outcome} className="flex justify-between gap-2">
                  <span className="text-ink capitalize">{row.outcome}</span>
                  <span className="text-muted">
                    {row.count} · {row.averageLatencyMs === null ? '—' : `${row.averageLatencyMs} ms`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
