import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, BookOpenIcon, ChevronDownIcon, MessageCircleIcon } from 'lucide-react';
import { DISCLAIMER, faqKnowledge } from '../../guidance/knowledge';
import { Button } from '../../components/ui/Button';
import { Card, Chip, PageHeader } from '../../components/ui/Primitives';

/**
 * Surfaces the guidance knowledge base that already powers Strand Assistance.
 * Every passage below is existing content; nothing is generated or invented.
 */
export function LearningGuide() {
  const [openId, setOpenId] = useState<string | null>(faqKnowledge[0]?.id ?? null);

  return (
    <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Learning resources"
        title="Learning guide"
        description="Plain-language explanations of how strands, tracks, college directions and recommendations work. This is the same knowledge base Strand Assistance answers from — written once, kept in one place."
        actions={
          <Button to="/app/assistance" size="sm" variant="secondary">
            Ask Strand Assistance
            <MessageCircleIcon className="h-4 w-4" aria-hidden />
          </Button>
        }
      />

      <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-brand-edge bg-brand-soft px-4 py-3.5">
        <BookOpenIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark" aria-hidden />
        <p className="text-[12.5px] leading-relaxed text-ink">{DISCLAIMER}</p>
      </div>

      <div className="mt-5 space-y-2.5">
        {faqKnowledge.map((entry) => {
          const expanded = openId === entry.id;
          return (
            <Card key={entry.id} className="overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(expanded ? null : entry.id)}
                aria-expanded={expanded}
                aria-controls={`guide-${entry.id}`}
                className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-[14.5px] font-semibold leading-snug text-ink">{entry.question}</span>
                <ChevronDownIcon
                  className={`mt-0.5 h-4 w-4 shrink-0 text-faint transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              </button>

              {expanded && (
                <div id={`guide-${entry.id}`} className="border-t border-line px-5 pb-5 pt-4">
                  {entry.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="mt-0 text-[13px] leading-relaxed text-muted first:mt-0 [&+p]:mt-2.5">
                      {paragraph}
                    </p>
                  ))}

                  {entry.points && entry.points.length > 0 && (
                    <dl className="mt-4 space-y-2.5">
                      {entry.points.map((point) => (
                        <div key={point.label} className="rounded-md border border-line bg-surface2/40 px-3.5 py-2.5">
                          <dt className="text-[12.5px] font-semibold text-ink">{point.label}</dt>
                          <dd className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{point.text}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {entry.suggestions && entry.suggestions.length > 0 && (
                    <div className="mt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">Ask about this</p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {entry.suggestions.map((suggestion) => (
                          <li key={suggestion}>
                            <Chip>{suggestion}</Chip>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="mt-5 p-5">
        <h2 className="text-[14.5px] font-semibold text-ink">Related pages</h2>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {[
            { to: '/app/activities', label: 'Recommended activities', detail: 'Practice tasks from your improvement programme.' },
            { to: '/app/program', label: 'Improvement program', detail: 'Your current plan and the skills it targets.' },
            { to: '/app/pathways', label: 'Career pathways', detail: 'College fields and career areas by strand.' },
            { to: '/app/progress', label: 'My progress', detail: 'What has changed between attempts.' }
          ].map((link) => (
            <Link
              key={link.label}
              to={link.to}
              className="group flex items-center justify-between gap-3 rounded-md border border-line px-3.5 py-2.5 transition-colors hover:border-brand/40"
            >
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-ink">{link.label}</span>
                <span className="block text-[11.5px] text-muted">{link.detail}</span>
              </span>
              <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-faint group-hover:text-brand" aria-hidden />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
