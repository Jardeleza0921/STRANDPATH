import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../lib/api';
import { Card, ErrorState, LoadingBlock, PageHeader, Stat } from '../../components/ui/Primitives';
import { CircularProgress } from '../../components/ui/CircularProgress';
import { BarList, ChartEmpty, ComparisonBars, DonutChart } from '../../components/ui/Charts';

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
  if (!data) return <LoadingBlock label="Calculating analytics…" />;

  const recommendationTotal = Object.values(data.recommendationDistribution).reduce((a, b) => a + b, 0);
  const selectionTotal = Object.values(data.selectionDistribution).reduce((a, b) => a + b, 0);
  const programmeTotal = data.programs.reduce((sum, row) => sum + row.n, 0);
  const activityTotal = data.activities.reduce((sum, row) => sum + row.n, 0);

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Reports"
        title="Engagement and effectiveness"
        description="Participation, completion and change, calculated from stored records. Counts only — no student names, emails or individual answers appear in these reports."
        actions={<Link to="/admin/students" className="text-[13px] font-medium text-brand hover:text-brand-dark">Student records →</Link>}
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Registered students" value={data.students} />
        <Stat label="Pre-assessment submissions" value={data.assessments.pre} note={`${data.completionRate}% of registered students`} />
        <Stat label="Follow-up submissions" value={data.assessments.post} note={`${data.reassessmentRate}% of pre-assessment submissions`} />
        <Stat label="Activity completion" value={`${data.activityCompletionRate}%`} note={`${activityTotal} activities assigned`} />
      </div>

      <Card className="mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">Completion at a glance</h2>
          <p className="text-[12px] text-muted">Each ring is a real ratio of stored records.</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
          <CircularProgress
            percent={data.completionRate}
            label="Assessment completion"
            caption="Students with a submitted pre-assessment"
          />
          <CircularProgress
            percent={data.reassessmentRate}
            tone="success"
            label="Follow-up rate"
            caption="Follow-up submissions per pre-assessment submission"
          />
          <CircularProgress
            percent={data.activityCompletionRate}
            tone="accent"
            label="Activity completion"
            caption="Completed programme activities"
          />
          <CircularProgress
            percent={programmeTotal ? Math.round(((data.programs.find((row) => row.status === 'completed')?.n ?? 0) / programmeTotal) * 100) : 0}
            label="Programmes finished"
            caption={`${data.programs.find((row) => row.status === 'completed')?.n ?? 0} of ${programmeTotal} programmes`}
          />
        </div>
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

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Average dimension scores</h2>
          <p className="mt-1 text-[11.5px] text-muted">
            Mean percentage per dimension across each student's latest pre-assessment.
          </p>
          {data.categoryAverages?.length ? (
            <BarList
              data={data.categoryAverages.map((row) => ({ label: row.label, value: row.percent, tone: 'brand' as const }))}
              max={100}
              unit="%"
            />
          ) : (
            <ChartEmpty>Dimension averages appear once a pre-assessment has been submitted.</ChartEmpty>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Initial versus follow-up</h2>
          <p className="mt-1 text-[11.5px] text-muted">
            Paired dimension percentages for students with both a pre- and post-assessment.
          </p>
          {data.postComparison?.length ? (
            <ComparisonBars data={data.postComparison} beforeLabel="Initial" afterLabel="Follow-up" />
          ) : (
            <ChartEmpty>No student has completed both a pre- and post-assessment yet.</ChartEmpty>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Programmes by status</h2>
          <DonutChart
            data={data.programs.map((row, index) => ({
              label: row.status.replace('_', ' '),
              value: row.n,
              tone: row.status === 'completed' ? 'success' : row.status === 'active' ? 'brand' : (['muted', 'warn', 'accent'] as const)[index % 3]
            }))}
            centerLabel="programmes"
            centerValue={programmeTotal}
            size={168}
          />
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Programme activities by status</h2>
          <BarList
            data={data.activities.map((row) => ({
              label: row.status.replace('_', ' '),
              value: row.n,
              tone: row.status === 'completed' ? ('success' as const) : row.status === 'in_progress' ? ('accent' as const) : ('muted' as const)
            }))}
            unit="activities"
          />
        </Card>
      </div>

      {data.engagement && data.students > 0 && (
        <Card className="mt-5 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Engagement by student</h2>
            <p className="text-[12px] text-muted">Distinct students, out of {data.students} registered.</p>
          </div>
          <BarList
            data={[
              { label: 'Started an assessment', value: data.engagement.assessed, tone: 'brand' },
              { label: 'Completed a follow-up', value: data.engagement.reassessed, tone: 'success' },
              { label: 'Has an improvement plan', value: data.engagement.withProgram, tone: 'accent' },
              { label: 'Recorded a completed activity', value: data.engagement.activePractice, tone: 'warn' }
            ]}
            max={data.students}
            unit="students"
          />
        </Card>
      )}

      <p className="mt-5 text-[11.5px] leading-relaxed text-faint">
        Aggregate figures are calculated directly from stored records. Assessment completion and follow-up rates
        describe participation; the comparison chart describes how answers changed between two attempts. Neither proves
        that the programme caused an improvement, and no controlled study has been conducted.
      </p>
    </div>
  );
}
