import React, { useEffect, useMemo, useState } from 'react';
import { PlusIcon, Trash2Icon, TrendingUpIcon } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import type { AcademicRecord, AcademicSummary, DashboardData, GrowthStage } from '../../types/api';
import { Button } from '../../components/ui/Button';
import {
  Alert,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  LoadingBlock,
  PageHeader,
  Select,
  Stat
} from '../../components/ui/Primitives';
import { BarList } from '../../components/ui/Charts';
import { ScoreBar } from '../../components/ui/Primitives';

interface AcademicsResponse {
  records: AcademicRecord[];
  summary: AcademicSummary;
  subjects: string[];
  gradeLevels: string[];
  sources: string[];
  note: string;
}

const gradeLevels = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'];

function schoolYearOptions(): string[] {
  const year = new Date().getFullYear();
  return [0, 1, 2, 3].map((offset) => `${year - offset}-${year - offset + 1}`);
}

const emptyForm = {
  id: null as number | null,
  schoolYear: schoolYearOptions()[0],
  gradeLevel: 'Grade 8',
  subject: 'Mathematics',
  firstGrading: '',
  secondGrading: '',
  thirdGrading: '',
  fourthGrading: '',
  finalGrade: '',
  source: 'Report card',
  reference: ''
};

export function AcademicGrowth() {
  const [data, setData] = useState<AcademicsResponse | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setError(null);
    Promise.all([api.get<AcademicsResponse>('/academics'), api.get<DashboardData>('/dashboard')])
      .then(([academics, dash]) => {
        setData(academics);
        setDashboard(dash);
        const grade = dash.profile?.gradeLevel;
        setForm((current) => ({ ...current, gradeLevel: grade && gradeLevels.includes(grade) ? grade : current.gradeLevel }));
      })
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(load, []);

  const timeline: GrowthStage[] = useMemo(() => dashboard?.growth ?? [], [dashboard]);

  const submit = async () => {
    setBusy(true);
    setFormError(null);
    setNotice(null);
    const payload = {
      schoolYear: form.schoolYear,
      gradeLevel: form.gradeLevel,
      subject: form.subject,
      firstGrading: form.firstGrading === '' ? null : Number(form.firstGrading),
      secondGrading: form.secondGrading === '' ? null : Number(form.secondGrading),
      thirdGrading: form.thirdGrading === '' ? null : Number(form.thirdGrading),
      fourthGrading: form.fourthGrading === '' ? null : Number(form.fourthGrading),
      finalGrade: form.finalGrade === '' ? null : Number(form.finalGrade),
      source: form.source,
      reference: form.reference || null
    };
    try {
      if (form.id) await api.put(`/academics/${form.id}`, payload);
      else await api.post('/academics', payload);
      setNotice(form.id ? 'Record updated. It stays labelled as self-reported.' : 'Record saved. It is labelled as self-reported, never as school-verified.');
      setForm({ ...emptyForm, schoolYear: form.schoolYear, gradeLevel: form.gradeLevel });
      load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (record: AcademicRecord) => {
    setBusy(true);
    setFormError(null);
    try {
      await api.del(`/academics/${record.id}`);
      setNotice('Record deleted.');
      load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return <LoadingBlock label="Loading your academic records…" />;
  const summary = data.summary;

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Private to you"
        title="Academic growth"
        description="Record the grades you choose to keep here and see how they change across grading periods, subjects and grade levels. These records are yours: administrators cannot open them, and a grade you enter is always labelled as self-reported."
      />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Subject records" value={summary.recordCount} note={`${summary.subjects.length} subjects`} />
        <Stat label="Overall average" value={summary.overall === null ? '—' : `${summary.overall}%`} note="From your recorded grades" />
        <Stat
          label="Change across years"
          value={summary.trend === null ? '—' : `${summary.trend > 0 ? '+' : ''}${summary.trend}`}
          note={summary.trend === null ? 'Add records in two school years' : 'Percentage-point difference'}
        />
        <Stat
          label="Verification"
          value={summary.verification.schoolVerified}
          note={`${summary.verification.selfReported} self-reported · 0 school-verified`}
        />
      </div>

      {summary.hasData ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-ink">Subject averages</h2>
            <p className="mt-1 text-[11.5px] text-muted">Every bar is calculated from your own records.</p>
            <div className="mt-4">
              <BarList
                data={summary.subjects.map((subject) => ({
                  label: subject.subject,
                  value: subject.average,
                  tone: 'brand' as const,
                  note: `${subject.records} record${subject.records === 1 ? '' : 's'}`
                }))}
                max={100}
                unit="%"
              />
            </div>
            <p className="mt-3 text-[11.5px] text-muted">
              {summary.strongest ? `Highest average so far: ${summary.strongest.subject}.` : ''}{' '}
              {summary.needsSupport && summary.needsSupport.subject !== summary.strongest?.subject
                ? `Most room to grow: ${summary.needsSupport.subject}. This is a description of your records, not a prediction.`
                : ''}
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-ink">Trend by grading period</h2>
            <p className="mt-1 text-[11.5px] text-muted">Averages of every subject recorded in each period.</p>
            <div className="mt-4 space-y-3">
              {summary.periods.map((period) => (
                <div key={period.period}>
                  <div className="flex items-baseline justify-between text-[12.5px]">
                    <span className="text-ink">{period.period}</span>
                    <span className="tabular-nums text-muted">{period.average === null ? 'No data' : `${period.average}%`}</span>
                  </div>
                  <div className="mt-1.5">
                    <ScoreBar percent={period.average ?? 0} tone="success" label={period.period} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <Card className="mt-6 p-6">
          <EmptyState
            icon={TrendingUpIcon}
            title="No academic records yet"
            description="Add one subject grade below and your charts, subject averages and growth timeline will start filling in from real data."
          />
        </Card>
      )}

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">{form.id ? 'Edit a record' : 'Add a subject grade'}</h2>
          <p className="mt-1 text-[11.5px] text-muted">Enter only what you are comfortable keeping. Missing grading periods are allowed.</p>
          {formError && <div className="mt-3"><Alert tone="danger">{formError}</Alert></div>}
          {notice && <div className="mt-3"><Alert tone="success">{notice}</Alert></div>}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-[12px] font-medium text-ink">
              School year
              <Select className="mt-1" value={form.schoolYear} onChange={(e) => setForm({ ...form, schoolYear: e.target.value })}>
                {schoolYearOptions().map((year) => <option key={year} value={year}>{year}</option>)}
              </Select>
            </label>
            <label className="text-[12px] font-medium text-ink">
              Grade level
              <Select className="mt-1" value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })}>
                {gradeLevels.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
              </Select>
            </label>
            <label className="text-[12px] font-medium text-ink sm:col-span-2">
              Subject
              <Select className="mt-1" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {data.subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
              </Select>
            </label>
            {(['firstGrading', 'secondGrading', 'thirdGrading', 'fourthGrading'] as const).map((key, index) => (
              <label key={key} className="text-[12px] font-medium text-ink">
                {['First grading', 'Second grading', 'Third grading', 'Fourth grading'][index]}
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="sp-input mt-1 w-full"
                  placeholder="Optional"
                />
              </label>
            ))}
            <label className="text-[12px] font-medium text-ink">
              Final grade
              <input
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={form.finalGrade}
                onChange={(e) => setForm({ ...form, finalGrade: e.target.value })}
                className="sp-input mt-1 w-full"
                placeholder="Optional"
              />
            </label>
            <label className="text-[12px] font-medium text-ink">
              Source
              <Select className="mt-1" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                {data.sources.map((source) => <option key={source} value={source}>{source}</option>)}
              </Select>
            </label>
            <label className="text-[12px] font-medium text-ink sm:col-span-2">
              Reference <span className="font-normal text-muted">(optional)</span>
              <input
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
                className="sp-input mt-1 w-full"
                placeholder="e.g. Report card reference you want to remember"
                maxLength={160}
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={submit} disabled={busy}>
              <PlusIcon className="h-4 w-4" aria-hidden />
              {form.id ? 'Save changes' : 'Add record'}
            </Button>
            {form.id && (
              <Button size="sm" variant="secondary" onClick={() => setForm(emptyForm)} disabled={busy}>
                Cancel edit
              </Button>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Verification state is controlled by the system, not by this form. STRANDPATH never shows a student-entered grade as school-verified.
          </p>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-ink">Growth timeline, Grades 6–9</h2>
            <p className="mt-1 text-[11.5px] text-muted">Your stage, your records and your activity evidence — private to you.</p>
            <ol className="mt-4 space-y-3">
              {timeline.map((stage) => (
                <li key={stage.gradeLevel} className={`rounded-md border px-3.5 py-3 ${stage.status === 'recorded' ? 'border-brand-edge bg-brand-soft/40' : 'border-line'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-ink">{stage.gradeLevel} · {stage.stage}</p>
                    <Chip tone={stage.status === 'recorded' ? 'success' : 'neutral'}>
                      {stage.status === 'recorded' ? 'Records added' : 'Ahead'}
                    </Chip>
                  </div>
                  <p className="mt-1 text-[11.5px] text-muted">{stage.purpose}</p>
                  <p className="mt-1.5 text-[12px] text-ink">
                    {stage.academicAverage === null ? 'No grades recorded for this grade yet.' : `Average ${stage.academicAverage}% across ${stage.subjects.length} subject${stage.subjects.length === 1 ? '' : 's'}.`}
                    {stage.activities > 0 ? ` ${stage.activities} activity record${stage.activities === 1 ? '' : 's'}.` : ''}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-semibold text-ink">Your records</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">{data.note}</p>
        </div>
        {data.records.length === 0 ? (
          <p className="px-5 py-6 text-[13px] text-muted">No records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[12.5px]">
              <thead className="bg-canvas text-[10.5px] uppercase tracking-[0.05em] text-faint">
                <tr>
                  <th className="px-4 py-2.5">School year</th>
                  <th className="px-4 py-2.5">Grade</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Periods</th>
                  <th className="px-4 py-2.5">Average</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.records.map((record) => (
                  <tr key={record.id}>
                    <td className="px-4 py-2.5 text-muted">{record.schoolYear}</td>
                    <td className="px-4 py-2.5 text-muted">{record.gradeLevel}</td>
                    <td className="px-4 py-2.5 font-medium text-ink">{record.subject}</td>
                    <td className="px-4 py-2.5 text-muted">
                      {[record.firstGrading, record.secondGrading, record.thirdGrading, record.fourthGrading]
                        .map((value) => (value === null ? '—' : value))
                        .join(' / ')}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-ink">{record.average === null ? '—' : `${record.average}%`}</td>
                    <td className="px-4 py-2.5">
                      <Chip tone={record.verificationStatus === 'school_verified' ? 'success' : 'neutral'}>
                        {record.verificationStatus === 'school_verified' ? 'School-verified' : 'Self-reported'}
                      </Chip>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="text-[11.5px] font-medium text-brand hover:underline"
                          onClick={() =>
                            setForm({
                              id: record.id,
                              schoolYear: record.schoolYear,
                              gradeLevel: record.gradeLevel,
                              subject: record.subject,
                              firstGrading: record.firstGrading === null ? '' : String(record.firstGrading),
                              secondGrading: record.secondGrading === null ? '' : String(record.secondGrading),
                              thirdGrading: record.thirdGrading === null ? '' : String(record.thirdGrading),
                              fourthGrading: record.fourthGrading === null ? '' : String(record.fourthGrading),
                              finalGrade: record.finalGrade === null ? '' : String(record.finalGrade),
                              source: record.source,
                              reference: record.reference ?? ''
                            })
                          }
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="text-danger hover:opacity-80"
                          aria-label={`Delete ${record.subject} record`}
                          onClick={() => remove(record)}
                          disabled={busy}
                        >
                          <Trash2Icon className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
