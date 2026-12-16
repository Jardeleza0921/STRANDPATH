import React, { useEffect, useState } from 'react';
import { api, errorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Alert, Card, ErrorState, Field, LoadingBlock, PageHeader, TextArea, TextInput } from '../../components/ui/Primitives';

interface SettingsData {
  settings: {
    retentionMonths: number;
    supportEmail: string;
    notice: string;
    requirements: { questionnaires: number; activities: number; academicRecords: number };
  };
  questionnaire: { version: string; status: string; activated_at: string | null } | null;
  staff: { id: number; name: string; email: string; role: string }[];
}

export function AdminSettings() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [form, setForm] = useState<SettingsData['settings'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    api
      .get<SettingsData>('/admin/settings')
      .then((result) => {
        setData(result);
        setForm(result.settings);
      })
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(load, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.put('/admin/settings', form);
      setMessage('Settings saved.');
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error && !data) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} onRetry={load} /></div>;
  if (!data || !form) return <LoadingBlock label="Loading settings…" />;

  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Configuration"
        title="System settings"
        description="Privacy, support contact and the active questionnaire. Student guidance runs locally in the browser and needs no provider credentials."
      />

      {message && <div className="mt-4"><Alert tone="success">{message}</Alert></div>}
      {error && <div className="mt-4"><Alert tone="danger">{error}</Alert></div>}

      <form onSubmit={save} className="mt-5 space-y-5">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Privacy and support</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Record retention (months)" htmlFor="retention" hint="Stated to students; deletion is manual until a retention job is configured.">
              <TextInput
                id="retention"
                type="number"
                min={1}
                max={120}
                value={form.retentionMonths}
                onChange={(e) => setForm({ ...form, retentionMonths: Number(e.target.value) })}
              />
            </Field>
            <Field label="Support contact email" htmlFor="support-email">
              <TextInput
                id="support-email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Notice shown in the admin area" htmlFor="notice" hint="Optional. For example, a data-privacy contact or review deadline.">
              <TextArea id="notice" className="min-h-[80px]" value={form.notice} onChange={(e) => setForm({ ...form, notice: e.target.value })} />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Completion requirements</h2>
          <p className="mt-1 text-[12px] text-muted">
            A student's certificate is calculated from these values and their own approved records. Students cannot mark a requirement complete by hand.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field label="Questionnaires" htmlFor="req-questionnaires" hint="Submitted assessments required">
              <TextInput
                id="req-questionnaires"
                type="number"
                min={0}
                max={20}
                value={form.requirements.questionnaires}
                onChange={(e) => setForm({ ...form, requirements: { ...form.requirements, questionnaires: Number(e.target.value) } })}
              />
            </Field>
            <Field label="Passed activities" htmlFor="req-activities" hint="Programme activities that passed the rubric check">
              <TextInput
                id="req-activities"
                type="number"
                min={0}
                max={100}
                value={form.requirements.activities}
                onChange={(e) => setForm({ ...form, requirements: { ...form.requirements, activities: Number(e.target.value) } })}
              />
            </Field>
            <Field label="Academic records" htmlFor="req-academics" hint="Student-recorded subject grades">
              <TextInput
                id="req-academics"
                type="number"
                min={0}
                max={40}
                value={form.requirements.academicRecords}
                onChange={(e) => setForm({ ...form, requirements: { ...form.requirements, academicRecords: Number(e.target.value) } })}
              />
            </Field>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</Button>
        </div>
      </form>

      <Card className="mt-5 p-5">
        <h2 className="text-[15px] font-semibold text-ink">Active questionnaire</h2>
        <p className="mt-2 text-[13px] text-muted">
          {data.questionnaire
            ? `Version ${data.questionnaire.version} · activated ${data.questionnaire.activated_at ? new Date(data.questionnaire.activated_at).toLocaleString() : 'unknown'}`
            : 'No active questionnaire version.'}
        </p>
        <p className="mt-2 text-[11.5px] text-faint">
          Manage versions under Questionnaire. Active versions are immutable; completed assessments keep the version
          they were scored with.
        </p>
      </Card>

      <Card className="mt-5 p-5">
        <h2 className="text-[15px] font-semibold text-ink">Staff accounts</h2>
        <ul className="mt-2 space-y-1.5 text-[13px]">
          {data.staff.map((person) => (
            <li key={person.id} className="flex flex-wrap justify-between gap-2">
              <span className="text-ink">{person.name} <span className="text-muted">({person.email})</span></span>
              <span className="capitalize text-muted">{person.role}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
          STRANDPATH has two roles: students and administrators. Administrators can review aggregate statistics and
          manage settings, questionnaires, strands and activities. Administrator access is provisioned separately and is
          never granted by student registration or Google sign-up.
        </p>
      </Card>
    </div>
  );
}
