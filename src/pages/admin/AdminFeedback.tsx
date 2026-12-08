import React, { useEffect, useState } from 'react';
import { MessageSquareIcon, StarIcon } from 'lucide-react';
import { api, errorMessage, formatDate } from '../../lib/api';
import { BarList } from '../../components/ui/Charts';
import {
  Alert,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  LoadingBlock,
  PageHeader,
  Stat
} from '../../components/ui/Primitives';

interface FeedbackResponse {
  total: number;
  average: number | null;
  distribution: { rating: number; count: number }[];
  reviews: { id: number; rating: number; message: string; createdAt: string }[];
  note: string;
}

export function AdminFeedback() {
  const [data, setData] = useState<FeedbackResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<FeedbackResponse>('/admin/feedback')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!data) return <LoadingBlock label="Loading anonymous feedback…" />;

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Anonymous feedback"
        title="What students say"
        description="Ratings and written reviews are stored without a student identifier. Identifying details in reviews are redacted, and there is no lookup that can reveal an author."
      />

      <div className="mt-5">
        <Alert tone="info" title="Privacy-protected feedback">
          {data.note}
        </Alert>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Feedback submissions" value={data.total} note="Anonymous" />
        <Stat label="Average rating" value={data.average === null ? '—' : `${data.average} / 5`} note="All star ratings" />
        <Stat label="Written reviews" value={data.reviews.length} note="Redacted before display" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <StarIcon className="h-4 w-4 text-accent" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">Rating distribution</h2>
          </div>
          <div className="mt-4">
            {data.total === 0 ? (
              <p className="text-[13px] text-muted">No ratings yet.</p>
            ) : (
              <BarList
                data={[...data.distribution].reverse().map((row) => ({
                  label: `${row.rating} star${row.rating === 1 ? '' : 's'}`,
                  value: row.count,
                  tone: 'accent' as const
                }))}
                max={Math.max(1, ...data.distribution.map((row) => row.count))}
                unit="responses"
              />
            )}
          </div>
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
            Satisfaction is self-reported. It describes how students rate the system, not whether their academic outcomes changed.
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <MessageSquareIcon className="h-4 w-4 text-brand" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">Anonymous written reviews</h2>
          </div>
          {data.reviews.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={MessageSquareIcon}
                title="No written reviews yet"
                description="Students can add an optional comment with their star rating. Comments arrive here with names, emails, links, phone numbers and handles removed."
              />
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.reviews.map((review, index) => (
                <li key={review.id} className="rounded-md border border-line px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-faint">
                      Anonymous review {index + 1}
                    </p>
                    <Chip tone="neutral">{review.rating} / 5</Chip>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-ink">{review.message}</p>
                  <p className="mt-1.5 text-[10.5px] text-faint">{formatDate(review.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
