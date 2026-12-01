import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ActivityIcon, BarChart3Icon, ClipboardListIcon, UsersIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { Card, Chip, ErrorState, LoadingBlock, PageHeader, Stat } from '../../components/ui/Primitives';
import { CircularProgress } from '../../components/ui/CircularProgress';
import { BarList, ChartEmpty, DonutChart } from '../../components/ui/Charts';

interface Overview {
  counts: {
    students: number;
    activeStudents: number;
    submitted: number;
    pre: number;
    post: number;
    activePrograms: number;
    completedPrograms: number;
    completedActivities: number;
    openTickets: number;
    assessmentCompletionRate: number;
    selectionRate: number;
    verifiedStudents: number;
    unverifiedStudents: number;
    suspendedStudents: number;
    expiredStudents: number;
    gradeDistribution: Record<string, number>;
    newStudents7d: number;
    newStudents30d: number;
    postParticipants: number;
    studentsWithPrograms: number;
    highPriorityTickets: number;
  };
  recentLogs: { id: number; action: string; target: string | null; createdAt: string; actor: string }[];
  recentAssessments: { id: number; type: string; submittedAt: string; student: string }[];
  recentRegistrations: { id: number; name: string; email: string; verified: boolean; createdAt: string }[];
}

export function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Overview>('/admin/overview')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!data) return <LoadingBlock label="Loading administration overview…" />;

  const { counts } = data;
  const hasStudents = counts.students > 0;
  const grades = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'];

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Administration"
        title="System overview"
        description="Aggregate activity from the school's STRANDPATH deployment, grouped into system health, participation, assessment and development. Individual records are only visible inside student pages and every access is logged."
        actions={<Link to="/admin/students" className="text-[13px] font-medium text-brand hover:text-brand-dark">Manage students →</Link>}
      />

      {/* A. System overview */}
      <SectionHeading
        icon={UsersIcon}
        title="System overview"
        description="Accounts and the records attached to them."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Registered students" value={counts.students} note={`${counts.activeStudents} active · ${counts.suspendedStudents} suspended`} />
        <Stat label="Assessments submitted" value={counts.submitted} note={`${counts.pre} pre · ${counts.post} post`} />
        <Stat label="Verified emails" value={counts.verifiedStudents} note={`${counts.unverifiedStudents} awaiting confirmation`} />
        <Stat label="Open support requests" value={counts.openTickets} note={`${counts.highPriorityTickets} high priority`} />
        <Stat label="New in 7 days" value={counts.newStudents7d} note={`${counts.newStudents30d} in 30 days`} />
        <Stat label="Students with a plan" value={counts.studentsWithPrograms} note={`${counts.activePrograms} active programmes`} />
        <Stat label="Activities completed" value={counts.completedActivities} note={`${counts.completedPrograms} programmes completed`} />
        <Stat label="Expired accounts" value={counts.expiredStudents ?? 0} note="Grade 9 accounts past their year" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Students per grade</h2>
          <p className="mt-1 text-[12px] text-muted">STRANDPATH supports Grade 6 to Grade 9 only.</p>
          <BarList
            data={grades.map((grade, index) => ({
              label: grade,
              value: counts.gradeDistribution?.[grade] ?? 0,
              tone: index === 3 ? 'accent' : 'brand'
            }))}
            unit="students"
          />
          <p className="mt-3 text-[11.5px] text-faint">
            {counts.gradeDistribution?.['Not set'] ?? 0} student(s) have not confirmed a grade · {counts.expiredStudents ?? 0} expired
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Email confirmation</h2>
          <p className="mt-1 text-[12px] text-muted">Confirmation keeps password recovery working.</p>
          <DonutChart
            data={[
              { label: 'Verified', value: counts.verifiedStudents, tone: 'success' },
              { label: 'Awaiting confirmation', value: counts.unverifiedStudents, tone: 'warn' }
            ]}
            centerLabel="students"
            centerValue={counts.students}
            size={160}
          />
        </Card>
      </div>

      {/* B. Student engagement */}
      <SectionHeading
        icon={ActivityIcon}
        title="Student engagement"
        description="How many students have taken part in each part of the system. Participation is not the same as improvement."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Participation by student</h2>
          <p className="mt-1 text-[12px] text-muted">Distinct students, out of {counts.students} registered.</p>
          <BarList
            data={[
              { label: 'Email confirmed', value: counts.verifiedStudents, tone: 'success' },
              { label: 'Account active', value: counts.activeStudents, tone: 'brand' },
              { label: 'Completed a follow-up', value: counts.postParticipants, tone: 'accent' },
              { label: 'Has an improvement plan', value: counts.studentsWithPrograms, tone: 'brand' }
            ]}
            max={hasStudents ? counts.students : 1}
            unit="students"
          />
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Recorded activity</h2>
          <p className="mt-1 text-[12px] text-muted">Counts read directly from stored records.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <MiniStat label="Pre-assessments" value={counts.pre} />
            <MiniStat label="Follow-up assessments" value={counts.post} />
            <MiniStat label="Active programmes" value={counts.activePrograms} />
            <MiniStat label="Activities completed" value={counts.completedActivities} />
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
            Activities are recorded from student reflections. A rise in activity does not by itself show a rise in
            assessment results.
          </p>
        </Card>
      </div>

      {/* C. Assessment analytics */}
      <SectionHeading
        icon={BarChart3Icon}
        title="Assessment analytics"
        description="Completion and choice, calculated from submitted assessment records."
        action={<Link to="/admin/analytics" className="text-[12.5px] font-medium text-brand hover:text-brand-dark">Open full analytics →</Link>}
      />
      <Card className="p-5">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <CircularProgress
            percent={counts.assessmentCompletionRate}
            label="Assessment completion"
            caption="Students with a submitted pre-assessment"
            size={96}
          />
          <CircularProgress
            percent={counts.selectionRate}
            tone="success"
            label="Strand selected"
            caption="Of students who completed a pre-assessment"
            size={96}
          />
          <CircularProgress
            percent={counts.pre ? Math.round((counts.post / counts.pre) * 100) : 0}
            tone="accent"
            label="Follow-up rate"
            caption="Follow-up submissions per pre-assessment submission"
            size={96}
          />
          <div className="flex flex-col justify-center rounded-lg bg-canvas px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">Students reassessed</p>
            <p className="mt-1.5 text-[24px] font-semibold tabular-nums text-ink">{counts.postParticipants}</p>
            <p className="mt-1 text-[11.5px] leading-snug text-muted">
              Distinct students with a submitted follow-up assessment.
            </p>
          </div>
        </div>
      </Card>

      {/* D. Student development */}
      <SectionHeading
        icon={ClipboardListIcon}
        title="Student development"
        description="Programmes, activities and follow-up outcomes as recorded."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Programmes by status</h2>
          {counts.activePrograms + counts.completedPrograms === 0 ? (
            <ChartEmpty>No programme has been generated yet.</ChartEmpty>
          ) : (
            <DonutChart
              data={[
                { label: 'Active', value: counts.activePrograms, tone: 'brand' },
                { label: 'Completed', value: counts.completedPrograms, tone: 'success' }
              ]}
              centerLabel="programmes"
              centerValue={counts.activePrograms + counts.completedPrograms}
              size={160}
            />
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Development milestones</h2>
          <div className="mt-4 space-y-3">
            <Milestone label="Students with a plan" value={counts.studentsWithPrograms} total={counts.students} />
            <Milestone label="Activities completed" value={counts.completedActivities} />
            <Milestone label="Programmes completed" value={counts.completedPrograms} total={counts.activePrograms + counts.completedPrograms} />
            <Milestone label="Students who reassessed" value={counts.postParticipants} total={counts.students} />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Recent submissions</h2>
          {data.recentAssessments.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted">No submitted assessments yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {data.recentAssessments.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="text-[13px] text-ink">{item.student}</span>
                  <span className="text-[12px] text-muted">
                    {item.type} · {formatDate(item.submittedAt, true)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-ink">Newest students</h2>
            <Link to="/admin/students" className="text-[12px] font-medium text-brand">View all</Link>
          </div>
          {data.recentRegistrations.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted">No student accounts yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {data.recentRegistrations.map((student) => (
                <li key={student.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-ink">{student.name}</span>
                    <span className="block truncate text-[11.5px] text-muted">{student.email}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Chip tone={student.verified ? 'success' : 'warn'}>{student.verified ? 'Confirmed' : 'Unconfirmed'}</Chip>
                    <span className="text-[11.5px] text-faint">{formatDate(student.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-ink">Recent administrative activity</h2>
            <Link to="/admin/logs" className="text-[12px] font-medium text-brand">View all</Link>
          </div>
          {data.recentLogs.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted">No administrative actions logged yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data.recentLogs.map((log) => (
                <li key={log.id} className="text-[12px] text-muted">
                  <Chip>{log.action}</Chip>{' '}
                  <span className="text-ink">{log.actor}</span>
                  {log.target ? ` · ${log.target}` : ''} · {formatDate(log.createdAt, true)}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-5 text-[11.5px] leading-relaxed text-faint">
        Every figure on this page is counted from stored records in the current deployment. Participation and
        improvement are reported separately; no controlled study has been conducted.
      </p>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
  action
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mt-8 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-line bg-canvas px-3.5 py-3">
      <p className="text-[11.5px] text-muted">{label}</p>
      <p className="mt-1 text-[20px] font-semibold tabular-nums text-ink">{value}</p>
    </div>
  );
}

function Milestone({ label, value, total }: { label: string; value: number; total?: number }) {
  const percent = total ? Math.round((value / total) * 100) : null;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="text-ink">{label}</span>
        <span className="tabular-nums text-muted">
          {value}
          {total !== undefined ? ` of ${total}` : ''}
        </span>
      </div>
      {percent !== null && (
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line/70">
          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}
