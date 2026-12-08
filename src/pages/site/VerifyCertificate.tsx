import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheckIcon, ShieldXIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { Card, ErrorState, LoadingBlock, PageHeader } from '../../components/ui/Primitives';

interface VerificationResponse {
  status: 'valid' | 'revoked' | 'not_found';
  valid: boolean;
  message?: string;
  certificate?: {
    title: string;
    code: string;
    program: string;
    gradeLevel: string | null;
    issuedAt: string;
    revokedAt: string | null;
    holder: string;
  };
  disclaimer?: string;
}

export function VerifyCertificate() {
  const { code = '' } = useParams();
  const [data, setData] = useState<VerificationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<VerificationResponse>(`/certificates/verify/${encodeURIComponent(code)}`)
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, [code]);

  if (error) return <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-6"><ErrorState message={error} /></div>;
  if (!data) return <LoadingBlock label="Checking this certificate…" />;

  const valid = data.status === 'valid';

  return (
    <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-6 lg:py-16">
      <PageHeader
        eyebrow="Certificate verification"
        title={valid ? 'This certificate is valid.' : data.status === 'revoked' ? 'This certificate was revoked.' : 'Certificate not found.'}
        description="Verification checks only the certificate record. It never reveals a student's account, email address or full name."
      />

      <Card className="mt-6 p-6">
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${valid ? 'bg-success-soft text-success' : 'bg-canvas text-muted'}`}>
            {valid ? <ShieldCheckIcon className="h-5 w-5" aria-hidden /> : <ShieldXIcon className="h-5 w-5" aria-hidden />}
          </span>
          <div className="min-w-0">
            {data.certificate ? (
              <>
                <p className="text-[15px] font-semibold text-ink">{data.certificate.title}</p>
                <p className="mt-0.5 text-[12.5px] text-muted">{data.certificate.program}</p>
                <dl className="mt-4 grid gap-3 text-[12.5px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">Certificate code</dt>
                    <dd className="mt-0.5 font-mono text-ink">{data.certificate.code}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">Holder</dt>
                    <dd className="mt-0.5 text-ink">{data.certificate.holder}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">Issued</dt>
                    <dd className="mt-0.5 text-ink">{formatDate(data.certificate.issuedAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.05em] text-faint">Status</dt>
                    <dd className="mt-0.5 text-ink">{valid ? 'Valid' : 'Revoked'}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-[13px] leading-relaxed text-muted">
                {data.message ?? 'No STRANDPATH certificate matches that code. Check the code and try again.'}
              </p>
            )}
          </div>
        </div>
        {data.disclaimer && <p className="mt-5 border-t border-line pt-4 text-[11.5px] leading-relaxed text-muted">{data.disclaimer}</p>}
      </Card>
    </div>
  );
}
