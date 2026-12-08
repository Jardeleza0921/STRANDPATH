import React, { useEffect, useState } from 'react';
import { BuildingIcon } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { Alert, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, Stat } from '../../components/ui/Primitives';

interface AnalyticsResponse {
  students: number;
  schools?: { total: number; rows: { school: string; students: number | null; assessments: number | null }[] };
  privacy?: { minimumCohort: number; note: string };
}

export function AdminSchools() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AnalyticsResponse>('/admin/analytics')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!data) return <LoadingBlock label="Loading aggregate school adoption…" />;

  const minimum = data.privacy?.minimumCohort ?? 10;
  const rows = data.schools?.rows ?? [];

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Aggregate adoption"
        title="School participation"
        description="Adoption grouped by the school name students enter on their profile. These are aggregate counts only — no individual student, profile or activity can be opened from this page."
      />

      <div className="mt-5">
        <Alert tone="info" title="Small groups are hidden">
          A school group smaller than {minimum} students shows no count, because a precise number could identify a student. There is no student list or drill-down behind any figure.
        </Alert>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Participating schools" value={data.schools?.total ?? 0} note="Named on student profiles" />
        <Stat label="Registered students" value={data.students} note="Aggregate across all schools" />
        <Stat label="Visible school groups" value={rows.filter((row) => row.students !== null).length} note={`Groups below ${minimum} hidden`} />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-semibold text-ink">Adoption by school</h2>
          <p className="mt-1 text-[11.5px] text-muted">Students and submitted assessments. Hidden means the group is below the privacy threshold.</p>
        </div>
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={BuildingIcon}
              title="No schools to show yet"
              description="A school appears here once a student enters it on their own profile."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[13px]">
              <thead className="bg-canvas text-[10.5px] uppercase tracking-[0.05em] text-faint">
                <tr>
                  <th className="px-4 py-2.5">School</th>
                  <th className="px-4 py-2.5">Students</th>
                  <th className="px-4 py-2.5">Assessments submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={row.school}>
                    <td className="px-4 py-3 font-medium text-ink">{row.school}</td>
                    <td className="px-4 py-3 text-muted">{row.students === null ? 'Hidden (small group)' : row.students}</td>
                    <td className="px-4 py-3 text-muted">{row.assessments === null ? 'Hidden (small group)' : row.assessments}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
        STRANDPATH reports system utilization and participation. It does not claim that using the system improves academic outcomes; that would need a separate, properly controlled study.
      </p>
    </div>
  );
}
