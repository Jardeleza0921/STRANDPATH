import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DownloadIcon, PencilIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { formatExpiration } from '../../../shared/grades.js';
import { DashboardData } from '../../types/api';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Alert, Card, LoadingBlock, PageHeader } from '../../components/ui/Primitives';
import { Avatar } from '../../components/ui/Avatar';

function FieldValue({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">
        {value && value.trim() ? value : <span className="text-muted">Not added yet</span>}
      </dd>
    </div>
  );
}

/**
 * Read-only profile overview. Students view their own information and progress
 * here; every allowed change happens on the Profile Settings page.
 */
export function Profile() {
  const { user, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const needsGrade = Boolean(user && (!profile?.gradeLevel || !profile?.gradeConfirmedAt));
  const confirmGrade = needsGrade || searchParams.get('confirmGrade') === '1';
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .get<DashboardData>('/dashboard')
      .then(setDashboard)
      .catch(() => setDashboard(null));
  }, [user, profile?.updatedAt]);

  const exportData = async () => {
    setError(null);
    setMessage(null);
    try {
      const data = await api.get<Record<string, unknown>>('/profile/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `strandpath-records-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage('Your records were exported as a JSON file.');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!user) return <LoadingBlock />;

  const program = dashboard?.program ?? null;
  const scores = program?.scores ?? null;
  const assessmentCount = (dashboard?.assessment.preSubmitted ?? 0) + (dashboard?.assessment.postSubmitted ?? 0);

  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Account"
        title="Your profile"
        description="This page shows your personal and learning information. It is read-only. To change any detail, open Profile Settings."
        actions={
          <>
            <Button to="/app/settings?section=profile" size="sm">
              <PencilIcon className="h-4 w-4" aria-hidden /> Edit Profile Settings
            </Button>
            <Button variant="secondary" size="sm" onClick={exportData}>
              <DownloadIcon className="h-4 w-4" aria-hidden /> Export my records
            </Button>
          </>
        }
      />

      {confirmGrade && (
        <div className="mt-4">
          <Alert tone="info" title="Confirm your current grade">
            Choose Grade 6, Grade 7, Grade 8 or Grade 9 in{' '}
            <Link to="/app/settings?section=school" className="font-semibold underline">
              Profile Settings
            </Link>
            , then save. Grade 9 is the final supported grade.
          </Alert>
        </div>
      )}
      {message && <div className="mt-4"><Alert tone="success">{message}</Alert></div>}
      {error && <div className="mt-4"><Alert tone="danger">{error}</Alert></div>}

      <Card className="mt-5 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={user.name} src={profile?.avatarData ?? null} size="xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[22px] font-semibold tracking-[-0.01em] text-ink">{user.name}</h2>
            <p className="mt-0.5 text-[13px] text-muted">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-[11.5px]">
              <span className="rounded-full border border-line bg-canvas px-3 py-1 capitalize text-muted">{user.role} account</span>
              {profile?.gradeLevel && (
                <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted">{profile.gradeLevel}</span>
              )}
              {profile?.school && (
                <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted">{profile.school}</span>
              )}
              {profile?.selectedStrand && (
                <span className="rounded-full border border-success/20 bg-success-soft px-3 py-1 text-success">
                  Selected {profile.selectedStrand.toUpperCase()}
                </span>
              )}
              {profile?.accountExpiresAt && (
                <span className="rounded-full border border-warn/30 bg-warn-soft px-3 py-1 text-warn">
                  Grade 9 account expires {formatExpiration(profile.accountExpiresAt)}
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">Student information</h2>
          <dl className="mt-4 space-y-4">
            <FieldValue label="Full name" value={user.name} />
            <FieldValue label="School" value={profile?.school} />
            <FieldValue label="City or municipality" value={profile?.city} />
            <FieldValue label="Grade level" value={profile?.gradeLevel} />
            <FieldValue label="Selected strand" value={profile?.selectedStrand ? profile.selectedStrand.toUpperCase() : null} />
          </dl>
        </Card>

        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">Interests and strengths</h2>
          <dl className="mt-4 space-y-4">
            <FieldValue label="Interests" value={profile?.interests} />
            <FieldValue label="Strengths you notice in yourself" value={profile?.strengths} />
          </dl>
        </Card>

        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">Learning preferences</h2>
          <dl className="mt-4 space-y-4">
            <FieldValue label="How you prefer to learn" value={profile?.learningPreference} />
          </dl>
        </Card>

        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">Career interests and goals</h2>
          <dl className="mt-4 space-y-4">
            <FieldValue label="Career interest" value={profile?.careerInterest} />
            <FieldValue label="Goals for the next two years" value={profile?.goals} />
          </dl>
        </Card>
      </div>

      <Card className="mt-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">Learning progress summary</h2>
          <Link to="/app/progress" className="text-[12px] font-medium text-brand hover:underline">Open full progress</Link>
        </div>
        <p className="mt-1 text-[12px] text-muted">Taken from your saved records only. Assessment scores and activity scores stay separate.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-line bg-canvas px-3.5 py-3">
            <p className="text-[20px] font-semibold tabular-nums leading-none text-ink">{assessmentCount}</p>
            <p className="mt-1 text-[11.5px] text-muted">Assessments submitted</p>
          </div>
          <div className="rounded-md border border-line bg-canvas px-3.5 py-3">
            <p className="text-[20px] font-semibold tabular-nums leading-none text-ink">
              {program ? `${program.progress.completed}/${program.progress.total}` : '—'}
            </p>
            <p className="mt-1 text-[11.5px] text-muted">Activities approved</p>
          </div>
          <div className="rounded-md border border-line bg-canvas px-3.5 py-3">
            <p className="text-[20px] font-semibold tabular-nums leading-none text-ink">
              {scores?.averagePercent !== null && scores?.averagePercent !== undefined ? `${scores.averagePercent}%` : '—'}
            </p>
            <p className="mt-1 text-[11.5px] text-muted">Average activity score</p>
          </div>
          <div className="rounded-md border border-line bg-canvas px-3.5 py-3">
            <p className="text-[20px] font-semibold tabular-nums leading-none text-ink">{dashboard?.certificates?.length ?? 0}</p>
            <p className="mt-1 text-[11.5px] text-muted">Certificates issued</p>
          </div>
        </div>
      </Card>

      <Card className="mt-5 p-6">
        <h2 className="text-[15px] font-semibold text-ink">Account</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <FieldValue label="Email" value={user.email} />
          <FieldValue label="Account role" value={user.role} />
          <FieldValue label="Consent recorded" value={profile?.consentAt ? formatDate(profile.consentAt) : null} />
          <FieldValue label="Profile last updated" value={profile?.updatedAt ? formatDate(profile.updatedAt, true) : null} />
        </dl>
        <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
          Email and password are managed in Profile Settings. STRANDPATH does not ask for birth dates, addresses or ID numbers.
        </p>
      </Card>
    </div>
  );
}
