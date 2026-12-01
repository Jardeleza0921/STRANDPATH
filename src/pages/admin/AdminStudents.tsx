import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeftIcon, ChevronRightIcon, UsersIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Card, Chip, EmptyState, ErrorState, LoadingBlock, PageHeader, Select, TextInput } from '../../components/ui/Primitives';

interface StudentRow {
  id: number;
  name: string;
  email: string;
  status: 'active' | 'suspended';
  emailVerified: boolean;
  gradeLevel: string | null;
  school: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  assessments: number;
  selections: number;
  activePrograms: number;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}

export function AdminStudents() {
  const [students, setStudents] = useState<StudentRow[] | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 25, total: 0, pages: 1 });
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = () => {
    setError(null);
    api
      .get<{ students: StudentRow[]; pagination: Pagination }>(
        `/admin/students?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&page=${page}&pageSize=25`
      )
      .then((data) => {
        setStudents(data.students);
        setPagination(data.pagination);
      })
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, page]);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const from = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const to = Math.min(pagination.total, pagination.page * pagination.pageSize);
  const filtered = Boolean(search || status);

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Students"
        title="Student monitoring"
        description="Find a student, check their assessment and programme status, and open the full record. Opening a record is an auditable action; use it only when supporting that student."
        actions={<Button to="/admin/analytics" variant="secondary" size="sm">Engagement reports</Button>}
      />

      <Card className="mt-5 p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end">
          <label className="block text-[12px] text-muted">
            Search
            <TextInput
              className="mt-1"
              placeholder="Name, email or school"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search students by name, email or school"
            />
          </label>
          <label className="block text-[12px] text-muted">
            Account status
            <Select className="mt-1" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All students</option>
              <option value="active">Active only</option>
              <option value="suspended">Suspended only</option>
            </Select>
          </label>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            {filtered && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatus('');
                }}
              >
                Clear filters
              </Button>
            )}
            <p className="text-[12px] tabular-nums text-faint" aria-live="polite">
              {from}–{to} of {pagination.total}
            </p>
          </div>
        </div>
      </Card>

      {error && <div className="mt-4"><ErrorState message={error} onRetry={load} /></div>}

      {!students ? (
        <LoadingBlock label="Loading students…" />
      ) : students.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={UsersIcon}
            title={filtered ? 'No student matches these filters' : 'No student accounts yet'}
            description={
              filtered
                ? 'Try a shorter search term or clear the status filter.'
                : 'Accounts appear here as soon as students register on this deployment.'
            }
            action={
              filtered ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setStatus('');
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop / tablet table */}
          <Card className="mt-5 hidden overflow-hidden md:block">
            <div className="max-h-[70vh] overflow-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-[13px]">
                <thead className="sticky top-0 z-10">
                  <tr className="border-b border-line bg-surface2 text-[11px] uppercase tracking-[0.05em] text-faint">
                    <th scope="col" className="px-4 py-3 font-medium">Student</th>
                    <th scope="col" className="px-4 py-3 font-medium">Grade / school</th>
                    <th scope="col" className="px-4 py-3 font-medium">Assessment</th>
                    <th scope="col" className="px-4 py-3 font-medium">Plan</th>
                    <th scope="col" className="px-4 py-3 font-medium">Email</th>
                    <th scope="col" className="px-4 py-3 font-medium">Account</th>
                    <th scope="col" className="px-4 py-3 font-medium">Last sign-in</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Record</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id} className="border-b border-line/70 transition-colors last:border-0 hover:bg-surface2/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{student.name}</p>
                        <p className="text-[11.5px] text-muted">#{student.id} · joined {formatDate(student.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3 text-muted">
                        <span className="text-ink">{student.gradeLevel ?? '—'}</span>
                        <br />
                        <span className="text-[11.5px]">{student.school ?? 'No school recorded'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Chip tone={student.assessments > 0 ? 'brand' : 'neutral'}>
                            {student.assessments} submitted
                          </Chip>
                          <span className="text-[11.5px] text-muted">{student.selections} selected</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Chip tone={student.activePrograms > 0 ? 'success' : 'neutral'}>
                          {student.activePrograms > 0 ? `${student.activePrograms} active` : 'None'}
                        </Chip>
                      </td>
                      <td className="px-4 py-3">
                        <Chip tone={student.emailVerified ? 'success' : 'warn'}>
                          {student.emailVerified ? 'Confirmed' : 'Unconfirmed'}
                        </Chip>
                      </td>
                      <td className="px-4 py-3">
                        <Chip tone={student.status === 'active' ? 'success' : 'accent'}>{student.status}</Chip>
                      </td>
                      <td className="px-4 py-3 text-muted">{formatDate(student.lastLoginAt, true)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/admin/students/${student.id}`} className="font-medium text-brand hover:text-brand-dark">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Small screens: the same records as readable cards */}
          <ul className="mt-5 space-y-3 md:hidden">
            {students.map((student) => (
              <li key={student.id}>
                <Card className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink">{student.name}</p>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted">
                        #{student.id} · {student.gradeLevel ?? 'Grade not set'} · {student.school ?? 'No school recorded'}
                      </p>
                    </div>
                    <Link to={`/admin/students/${student.id}`} className="shrink-0 text-[12.5px] font-semibold text-brand">
                      Open
                    </Link>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Chip tone={student.status === 'active' ? 'success' : 'accent'}>{student.status}</Chip>
                    <Chip tone={student.emailVerified ? 'success' : 'warn'}>
                      {student.emailVerified ? 'Confirmed' : 'Unconfirmed'}
                    </Chip>
                    <Chip tone={student.assessments > 0 ? 'brand' : 'neutral'}>{student.assessments} assessments</Chip>
                    <Chip tone={student.activePrograms > 0 ? 'success' : 'neutral'}>
                      {student.activePrograms} active plans
                    </Chip>
                  </div>
                  <p className="mt-2.5 text-[11.5px] text-faint">Last sign-in {formatDate(student.lastLoginAt, true)}</p>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      {pagination.pages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-[12px] text-muted">
            Page {pagination.page} of {pagination.pages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeftIcon className="h-4 w-4" aria-hidden />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= pagination.pages}
              onClick={() => setPage((current) => Math.min(pagination.pages, current + 1))}
            >
              Next
              <ChevronRightIcon className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      )}

      <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
        Suspending an account ends its sessions immediately. Students keep their records unless the account is deleted by
        the student from Settings.
      </p>
    </div>
  );
}
