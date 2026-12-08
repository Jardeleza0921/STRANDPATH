import React, { useState } from 'react';
import { StarIcon } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { Alert, Card, PageHeader } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';

export function Feedback() {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!rating) {
      setError('Choose a star rating before sending.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await api.post<{ message: string }>('/feedback', { rating, message });
      setNotice(result.message);
      setRating(0);
      setMessage('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[760px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Anonymous"
        title="Tell us how STRANDPATH is working for you"
        description="Your rating and comments help improve the system. They are stored without your name, email or account, and administrators can only see anonymous reviews and overall totals."
      />

      <Card className="mt-6 p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-faint">How would you rate your experience?</p>
        <div className="mt-3 flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = value <= (hover || rating);
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value === 1 ? '' : 's'}`}
                onMouseEnter={() => setHover(value)}
                onMouseLeave={() => setHover(0)}
                onClick={() => setRating(value)}
                className={`rounded-md p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  active ? 'text-accent' : 'text-faint hover:text-accent/60'
                }`}
              >
                <StarIcon className="h-7 w-7" fill={active ? 'currentColor' : 'none'} aria-hidden />
              </button>
            );
          })}
          <span className="ml-2 text-[12.5px] text-muted">{rating ? `${rating} of 5` : 'Choose a rating'}</span>
        </div>

        <label htmlFor="feedback-message" className="mt-6 block text-[12px] font-medium text-ink">
          What should we keep, change or improve? <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="feedback-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={2000}
          rows={6}
          className="sp-input mt-1.5 w-full resize-y"
          placeholder="For example: the academic charts helped me see which subject to focus on."
        />
        <div className="mt-1 flex justify-between text-[11px] text-muted">
          <span>Do not include your name, email or other personal details — they will be removed.</span>
          <span>{message.length}/2000</span>
        </div>

        {error && <div className="mt-3"><Alert tone="danger">{error}</Alert></div>}
        {notice && <div className="mt-3"><Alert tone="success">{notice}</Alert></div>}

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-[11px] leading-relaxed text-muted">
            Feedback is not linked to your account, so it cannot be edited or deleted later.
          </p>
          <Button size="sm" onClick={submit} disabled={busy || !rating}>
            {busy ? 'Sending…' : 'Send anonymous feedback'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
