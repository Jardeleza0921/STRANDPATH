import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3Icon,
  BuildingIcon,
  ClipboardListIcon,
  GraduationCapIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
  StarIcon
} from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { Alert, Card, ErrorState, LoadingBlock, PageHeader, Stat } from '../../components/ui/Primitives';
import { BarList } from '../../components/ui/Charts';

interface Overview {
  counts: {
    students: number;
    activeStudents: number;
    suspendedStudents: number;
    schools: number;
    questionnairesPublished: number;
    activitiesPublished: number;
    submitted: number;
    pre: number;
    post: number;
    certificates: number;
    activeCertificates: number;
    openTickets: number;
    activeUsers: { daily: number; weekly: number; monthly: number };
    gradeDistribution: Record<string, number | null>;
  };
  feedback: { total: number; average: number | null };
  recentLogs: { id: number; action: string; target: string | null; createdAt: string; actor: string }[];
  privacy: { minimumCohort: number; note: string };
}

const contentLinks = [
  { to: '/admin/questionnaire', label: 'Questionnaires by grade', detail: 'Grade 6–9 content, answer keys and validation', icon: ClipboardListIcon },
  { to: '/admin/activities', label: 'Improvement activities', detail: 'Activities, completion requirements and rubrics', icon: GraduationCapIcon },
  { to: '/admin/strands', label: 'Pathways and strands', detail: 'Traditional and Strengthened SHS information', icon: BuildingIcon },
  { to: '/admin/feedback', label: 'Anonymous feedback', detail: 'Ratings, redacted reviews and satisfaction trends', icon: StarIcon },
  { to: '/admin/analytics', label: 'Aggregate engagement', detail: 'Privacy-protected usage and completion totals', icon: BarChart3Icon },
  { to: '/admin/settings', label: 'System settings', detail: 'Privacy, retention and completion requirements', icon: ShieldCheckIcon }
];

export function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    api
      .get<Overview>('/admin/overview')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(load, []);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return <LoadingBlock label="Loading the system overview…" />;
  const { counts } = data;

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Administration"
        title="System overview"
        description="How STRANDPATH is being used, how much educational content is published, and what students say anonymously. No individual student record is available anywhere in this area."
      />

      <div className="mt-5">
        <Alert tone="info" title="Student-private by design">
          {data.privacy.note} Grade and school groups smaller than {data.privacy.minimumCohort} students are hidden.
        </Alert>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Registered students" value={counts.students} note={`${counts.activeStudents} active · ${counts.suspendedStudents} suspended`} />
        <Stat label="Monthly active users" value={counts.activeUsers.monthly} note={`${counts.activeUsers.weekly} weekly · ${counts.activeUsers.daily} daily`} />
        <Stat label="Assessments submitted" value={counts.submitted} note={`${counts.pre} baseline · ${counts.post} follow-up`} />
        <Stat label="Certificates issued" value={counts.certificates} note={`${counts.activeCertificates} currently valid`} />
        <Stat label="Participating schools" value={counts.schools} note="Schools named on student profiles" />
        <Stat label="Published questionnaires" value={counts.questionnairesPublished} note="One per grade level" />
        <Stat label="Published activities" value={counts.activitiesPublished} note="Available for improvement programs" />
        <Stat label="Anonymous feedback" value={data.feedback.total} note={data.feedback.average === null ? 'No ratings yet' : `${data.feedback.average} / 5 average`} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Students by grade</h2>
          <p className="mt-1 text-[11.5px] text-muted">Counts only. Groups below {data.privacy.minimumCohort} students are suppressed.</p>
          <div className="mt-4">
            <BarList
              data={['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'].map((grade) => ({
                label: grade,
                value: counts.gradeDistribution[grade] ?? 0,
                tone: 'brand' as const,
                note: counts.gradeDistribution[grade] === null ? 'Hidden (small group)' : undefined
              }))}
              max={Math.max(1, ...Object.values(counts.gradeDistribution).map((value) => value ?? 0))}
              unit="students"
            />
          </div>
          <p className="mt-3 text-[11.5px] text-muted">
            {counts.gradeDistribution['Not set'] === null
              ? 'The number of students without a confirmed grade is hidden because the group is small.'
              : `${counts.gradeDistribution['Not set'] ?? 0} student(s) have not confirmed a grade.`}
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Recent administrative activity</h2>
          <p className="mt-1 text-[11.5px] text-muted">Content and settings changes only.</p>
          {data.recentLogs.length === 0 ? (
            <p className="mt-4 text-[13px] text-muted">No administrative actions recorded yet.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.recentLogs.map((log) => (
                <li key={log.id} className="flex items-start justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-ink">{log.action.replace(/\./g, ' · ')}</p>
                    <p className="truncate text-[11px] text-muted">{log.target ?? 'system'}</p>
                  </div>
                  <span className="shrink-0 text-[10.5px] text-faint">{formatDate(log.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {contentLinks.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group rounded-lg border border-line bg-surface p-4 transition-colors hover:border-brand"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-brand-soft text-brand">
              <item.icon className="h-4 w-4" aria-hidden />
            </span>
            <p className="mt-3 text-[13.5px] font-semibold text-ink group-hover:text-brand-dark">{item.label}</p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{item.detail}</p>
          </Link>
        ))}
      </div>

      <Card className="mt-6 p-5">
        <div className="flex items-start gap-2">
          <MessageSquareIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <p className="text-[11.5px] leading-relaxed text-muted">
            Admin areas can create and validate educational content, view aggregate engagement, review anonymous feedback and monitor technical health.
            They cannot open a student profile, search for a student, read individual grades, answers, submissions or certificates, or drill down from an aggregate figure to a person.
          </p>
        </div>
      </Card>
    </div>
  );
}
