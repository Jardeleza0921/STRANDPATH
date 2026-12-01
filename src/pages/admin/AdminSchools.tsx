import React, { useEffect, useMemo, useState } from 'react';
import { api, errorMessage } from '../../lib/api';
import { Card, EmptyState, ErrorState, LoadingBlock, PageHeader, ScoreBar, Stat } from '../../components/ui/Primitives';

interface StudentRow {
  id: number;
  school: string | null;
  gradeLevel: string | null;
  emailVerified: boolean;
  assessments: number;
  activePrograms: number;
  createdAt: string;
}

interface StudentsPayload {
  students: StudentRow[];
  pagination: { page: number; pageSize: number; total: number; pages: number };
}

interface SchoolSummary {
  name: string;
  students: number;
  verified: number;
  assessments: number;
  withAssessments: number;
  programs: number;
  newest: string;
}

/**
 * School adoption, aggregated from the student directory the deployment
 * already stores. Only counts are shown: no individual student rows, no
 * activity timelines. A school only exists here because a student typed it
 * into their profile, so it is a self-reported grouping, not a registry.
 */
export function AdminSchools() {
  const [students, setStudents] = useState<StudentRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [partial, setPartial] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadAll = async () => {
      try {
        const collected: StudentRow[] = [];
        let page = 1;
        let pages = 1;
        // Read every page the directory exposes so the totals are complete.
        while (page <= pages && page <= 20) {
          const data = await api.get<StudentsPayload>(`/admin/students?page=${page}&pageSize=100`);
          collected.push(...data.students);
          pages = data.pagination.pages;
          setTotal(data.pagination.total);
          page += 1;
        }
        if (cancelled) return;
        setStudents(collected);
        setPartial(pages > 20);
      } catch (err) {
        if (!cancelled) setError(errorMessage(err));
      }
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  const schools = useMemo<SchoolSummary[]>(() => {
    if (!students) return [];
    const map = new Map<string, SchoolSummary>();
    for (const student of students) {
      const name = student.school?.trim() ? student.school.trim() : 'Not provided';
      const entry =
        map.get(name) ??
        ({ name, students: 0, verified: 0, assessments: 0, withAssessments: 0, programs: 0, newest: student.createdAt } as SchoolSummary);
      entry.students += 1;
      entry.verified += student.emailVerified ? 1 : 0;
      entry.assessments += student.assessments;
      entry.withAssessments += student.assessments > 0 ? 1 : 0;
      entry.programs += student.activePrograms;
      if (student.createdAt > entry.newest) entry.newest = student.createdAt;
      map.set(name, entry);
    }
    return [...map.values()].sort((a, b) => b.students - a.students || a.name.localeCompare(b.name));
  }, [students]);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!students) return <LoadingBlock label="Grouping students by school…" />;

  const namedSchools = schools.filter((school) => school.name !== 'Not provided');
  const assessedStudents = schools.reduce((sum, school) => sum + school.withAssessments, 0);
  const largest = schools[0]?.students ?? 0;

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Administration"
        title="Schools"
        description="Adoption grouped by the school name students enter on their profile. These are aggregate counts only — this page never lists individual students or their activity."
      />

      {partial && (
        <p className="mt-4 rounded-lg border border-warn/25 bg-warn-soft px-4 py-3 text-[12.5px] text-warn">
          The directory returned more records than this page reads in one pass, so the figures below may undercount.
        </p>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Registered students" value={total || students.length} note="All accounts in this deployment" />
        <Stat label="Schools reported" value={namedSchools.length} note={`${schools.length - namedSchools.length} student(s) left it blank`} />
        <Stat
          label="Students assessed"
          value={assessedStudents}
          note={students.length ? `${Math.round((assessedStudents / students.length) * 100)}% of registered students` : 'No students yet'}
        />
        <Stat label="Active programmes" value={schools.reduce((sum, school) => sum + school.programs, 0)} note="Sum across all schools" />
      </div>

      {schools.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No schools to show yet"
            description="A school appears here once a student enters it on their profile. Until then there is nothing to aggregate."
          />
        </div>
      ) : (
        <Card className="mt-5 overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink">Students per school</h2>
            <p className="mt-1 text-[12px] text-muted">
              Self-reported from student profiles. Many deployments have a single school; the table still shows the true grouping.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-[0.05em] text-faint">
                  <th scope="col" className="px-5 py-3 font-medium">School</th>
                  <th scope="col" className="px-4 py-3 font-medium">Students</th>
                  <th scope="col" className="px-4 py-3 font-medium">Assessed</th>
                  <th scope="col" className="px-4 py-3 font-medium">Confirmed emails</th>
                  <th scope="col" className="px-4 py-3 font-medium">Active programmes</th>
                  <th scope="col" className="px-4 py-3 font-medium">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {schools.map((school) => (
                  <tr key={school.name} className="bg-surface">
                    <th scope="row" className="px-5 py-3 text-left font-medium text-ink">
                      {school.name}
                    </th>
                    <td className="px-4 py-3 tabular-nums text-ink">{school.students}</td>
                    <td className="px-4 py-3 tabular-nums text-muted">
                      {school.withAssessments}
                      <span className="ml-1 text-[11.5px] text-faint">
                        ({Math.round((school.withAssessments / school.students) * 100)}%)
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted">{school.verified}</td>
                    <td className="px-4 py-3 tabular-nums text-muted">{school.programs}</td>
                    <td className="px-4 py-3">
                      <div className="w-[120px]">
                        <ScoreBar
                          percent={largest ? (school.students / largest) * 100 : 0}
                          label={`${school.name}: ${school.students} students`}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
        Aggregate figures are derived from records in this deployment. In the static GitHub Pages build each browser has
        its own storage, so a school's real total across devices is not available here.
      </p>
    </div>
  );
}
