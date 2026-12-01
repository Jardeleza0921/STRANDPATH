import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListChecksIcon } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { AssessmentSummary } from '../../types/api';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, ErrorState, LoadingBlock, PageHeader } from '../../components/ui/Primitives';

/**
 * "Assessment review" entry point. Reviewing answers only makes sense for an
 * attempt that is still open, so this resolves the saved in-progress attempt
 * and hands over to the existing review screen. Nothing is submitted here.
 */
export function AssessmentReviewIndex() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [assessments, setAssessments] = useState<AssessmentSummary[] | null>(null);

  useEffect(() => {
    api
      .get<{ assessments: AssessmentSummary[] }>('/assessments')
      .then((data) => {
        const inProgress = data.assessments.find((item) => item.status === 'in_progress');
        if (inProgress) {
          navigate(`/app/assessment/${inProgress.id}/review`, { replace: true });
          return;
        }
        setAssessments(data.assessments);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [navigate]);

  if (error) return <div className="px-4 py-10 sm:px-8"><ErrorState message={error} /></div>;
  if (!assessments) return <LoadingBlock label="Checking your assessment…" />;

  const lastSubmitted = assessments.find((item) => item.status === 'submitted');

  return (
    <div className="mx-auto max-w-[860px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="My assessment"
        title="Assessment review"
        description="Check your answers before submitting, or revisit what you answered in a previous attempt. Answers are only edited inside the assessment itself."
      />

      <div className="mt-6">
        <EmptyState
          icon={ListChecksIcon}
          title="No assessment is open to review"
          description={
            lastSubmitted
              ? 'Every attempt you have started has been submitted. Your submitted answers and the reasoning behind each result are on the results page.'
              : 'When you start the assessment, you can revisit and check your answers before submitting.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button to="/app/assessment">Go to the assessment</Button>
              {lastSubmitted && (
                <Button to={`/app/results/${lastSubmitted.id}`} variant="secondary">
                  Open my latest results
                </Button>
              )}
            </div>
          }
        />
      </div>

      <Card className="mt-5 p-5">
        <h2 className="text-[14.5px] font-semibold text-ink">How review works</h2>
        <ul className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-muted">
          <li>During an attempt, every answer is saved as you go, so you can pause and come back.</li>
          <li>The review screen lists unanswered questions and lets you jump back to them.</li>
          <li>Submitting locks the attempt, keeps its questionnaire and algorithm versions, and produces results.</li>
          <li>Submitted attempts are never overwritten; a new attempt is a new record.</li>
        </ul>
      </Card>
    </div>
  );
}
