import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCapIcon, ShieldCheckIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import type { Certificate, CompletionState } from '../../types/api';
import { Button } from '../../components/ui/Button';
import { Alert, Card, Chip, EmptyState, ErrorState, LoadingBlock, PageHeader } from '../../components/ui/Primitives';

interface CertificatesResponse {
  certificates: Certificate[];
  completion: CompletionState;
  disclaimer: string;
}

export function Certificates() {
  const [data, setData] = useState<CertificatesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setError(null);
    api
      .get<CertificatesResponse>('/certificates')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(load, []);

  const issue = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await api.post('/certificates/issue');
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (certificate: Certificate) => {
    setBusy(true);
    setActionError(null);
    try {
      await api.post(`/certificates/${certificate.id}/revoke`, { reason: 'Revoked by the certificate holder.' });
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return <LoadingBlock label="Loading your certificates…" />;

  return (
    <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Private to you"
        title="My certificates"
        description="A STRANDPATH certificate records the requirements you completed. It is a system-issued recognition of participation — not an official DepEd diploma — and it does not replace your school's graduation credentials."
      />

      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Completion progress</h2>
            <p className="mt-1 text-[12.5px] text-muted">
              {data.completion.met
                ? 'Every configured requirement is complete. A certificate can be issued now.'
                : 'Only your own approved records count toward completion. You cannot mark a requirement complete by hand.'}
            </p>
          </div>
          <Chip tone={data.completion.met ? 'success' : 'neutral'}>{data.completion.percent}% complete</Chip>
        </div>
        <ul className="mt-5 space-y-3">
          {data.completion.checklist.map((item) => (
            <li key={item.key}>
              <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                <span className={item.complete ? 'text-ink' : 'text-muted'}>{item.label}</span>
                <span className="tabular-nums text-muted">{Math.min(item.current, item.required)} / {item.required}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas">
                <div
                  className={`h-full rounded-full ${item.complete ? 'bg-success' : 'bg-brand'}`}
                  style={{ width: `${item.required ? Math.min(100, (item.current / item.required) * 100) : 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={issue} disabled={busy || !data.completion.met}>
            <GraduationCapIcon className="h-4 w-4" aria-hidden />
            {busy ? 'Checking…' : 'Issue my certificate'}
          </Button>
          {!data.completion.met && (
            <span className="text-[11.5px] text-muted">
              Finish the remaining requirements in your{' '}
              <Link to="/app/program" className="font-medium text-brand hover:underline">Improvement Program</Link>.
            </span>
          )}
        </div>
        {actionError && <div className="mt-3"><Alert tone="danger">{actionError}</Alert></div>}
      </Card>

      <div className="mt-6">
        <h2 className="text-[15px] font-semibold text-ink">Issued certificates</h2>
        {data.certificates.length === 0 ? (
          <Card className="mt-3 p-6">
            <EmptyState
              icon={GraduationCapIcon}
              title="No certificate yet"
              description="Your certificate appears here after the configured questionnaire, activity and record requirements are met."
            />
          </Card>
        ) : (
          <ul className="mt-3 space-y-3">
            {data.certificates.map((certificate) => (
              <li key={certificate.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-faint">Certificate of completion</p>
                      <h3 className="mt-1 text-[17px] font-semibold text-ink">{certificate.title}</h3>
                      <p className="mt-1 text-[12.5px] text-muted">{certificate.program}</p>
                    </div>
                    <Chip tone={certificate.status === 'valid' ? 'success' : 'neutral'}>
                      {certificate.status === 'valid' ? 'Valid' : 'Revoked'}
                    </Chip>
                  </div>
                  <dl className="mt-4 grid gap-3 text-[12.5px] sm:grid-cols-3">
                    <div>
                      <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">Certificate code</dt>
                      <dd className="mt-0.5 font-mono text-ink">{certificate.code}</dd>
                    </div>
                    <div>
                      <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">Issued</dt>
                      <dd className="mt-0.5 text-ink">{formatDate(certificate.issuedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">Verification</dt>
                      <dd className="mt-0.5">
                        <Link to={`/verify/${certificate.code}`} className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                          <ShieldCheckIcon className="h-3.5 w-3.5" aria-hidden /> Open verification page
                        </Link>
                      </dd>
                    </div>
                  </dl>
                  {certificate.status === 'valid' && (
                    <button
                      type="button"
                      onClick={() => revoke(certificate)}
                      disabled={busy}
                      className="mt-4 text-[11.5px] font-medium text-danger hover:underline"
                    >
                      Revoke this certificate
                    </button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-[11.5px] leading-relaxed text-muted">{data.disclaimer}</p>
      </div>
    </div>
  );
}
