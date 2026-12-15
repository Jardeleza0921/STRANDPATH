import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircleIcon, BotIcon, ExternalLinkIcon, LockIcon, SendIcon, SparklesIcon } from 'lucide-react';
import { api } from '../../lib/api';
import { AGENT_INFO, AGENT_PROMPT_IDEAS, askAgent, type AgentReply, type StudentProfileContext } from '../../../shared/agent/agent.js';
import { Button } from '../../components/ui/Button';
import { Card, PageHeader } from '../../components/ui/Primitives';

interface ProgrammeShape {
  name: string;
  status: string;
  progress: { completed: number; total: number; percent: number; awaitingReview?: number };
  activities: {
    id: number;
    title: string;
    status: string;
    submission: {
      evaluation?: {
        percent: number;
        score: number;
        maxScore: number;
        evaluationStatus?: string;
        reviewRequired?: boolean;
        strengths?: string[];
        missing?: string[];
        improvements?: string[];
      } | null;
    } | null;
  }[];
}

interface DashboardShape {
  profile: { interests: string | null; strengths: string | null; goals: string | null; careerInterest: string | null } | null;
  assessment: { latestPre: { id: number } | null };
  program?: ProgrammeShape | null;
}

interface Message {
  role: 'user' | 'agent';
  text: string;
  reply?: AgentReply;
}

/** Render **bold** spans without a markdown dependency. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={index} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

/**
 * The guidance agent runs entirely in this browser or server process. The page
 * never calls an external AI service, and it sends no question to one.
 */
export function GuidanceAgent() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'agent',
      text:
        'Hello. I am the STRANDPATH Guide. I run inside STRANDPATH, so your question is not sent to an outside AI service. I can explain the SHS tracks and clusters, suggest careers and college programmes to explore, and explain how your results were computed.'
    }
  ]);
  const [question, setQuestion] = useState('');
  const [profile, setProfile] = useState<StudentProfileContext | null>(null);
  const [profileNote, setProfileNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<DashboardShape>('/dashboard')
      .then(async (dashboard) => {
        if (cancelled) return;
        const programme = dashboard.program ?? null;
        const base: StudentProfileContext = {
          interests: dashboard.profile?.interests ?? null,
          strengths: dashboard.profile?.strengths ?? null,
          goals: dashboard.profile?.goals ?? null,
          careerInterest: dashboard.profile?.careerInterest ?? null,
          ranked: [],
          development: [],
          programme: programme
            ? {
                name: programme.name,
                status: programme.status,
                progress: programme.progress,
                activities: programme.activities.map((activity) => {
                  const evaluation = activity.submission?.evaluation ?? null;
                  return {
                    id: activity.id,
                    title: activity.title,
                    status: activity.status,
                    evaluationStatus: evaluation?.evaluationStatus ?? (evaluation ? (evaluation.reviewRequired ? 'requires_review' : 'evaluated') : null),
                    score: evaluation
                      ? { percent: evaluation.percent, score: evaluation.score, maxScore: evaluation.maxScore }
                      : null,
                    strengths: evaluation?.strengths ?? [],
                    missing: evaluation?.missing ?? [],
                    improvements: evaluation?.improvements ?? [],
                    reviewRequired: Boolean(evaluation?.reviewRequired)
                  };
                })
              }
            : null
        };
        const id = dashboard.assessment.latestPre?.id;
        if (id) {
          try {
            const detail = await api.get<{ assessment: { ranked?: StudentProfileContext['ranked']; development?: StudentProfileContext['development'] } }>(
              `/assessments/${id}`
            );
            base.ranked = detail.assessment.ranked ?? [];
            base.development = detail.assessment.development ?? [];
          } catch {
            setProfileNote('Your latest results could not be loaded, so answers use general guidance only.');
          }
        }
        if (!cancelled) setProfile(base);
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const hasResults = useMemo(() => Boolean(profile?.ranked?.length), [profile]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const send = (value: string) => {
    const text = value.trim();
    if (!text || busy) return;
    setQuestion('');
    setMessages((current) => [...current, { role: 'user', text }]);
    setBusy(true);
    window.setTimeout(() => {
      const reply = askAgent({ question: text, profile });
      setMessages((current) => [...current, { role: 'agent', text: reply.answer.join('\n\n'), reply }]);
      setBusy(false);
    }, 30);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Built-in guidance agent"
        title="Ask the STRANDPATH Guide"
        description={
          <>
            A local assistant that uses the STRANDPATH curriculum and career knowledge base. It explains options and shows its sources. It does
            not decide your track and it does not replace a guidance counselor.
          </>
        }
        actions={<Button to="/app/careers" variant="secondary">Career directory</Button>}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
        <Card className="flex min-h-[460px] flex-col p-0">
          <div ref={listRef} aria-live="polite" className="max-h-[520px] min-h-[340px] flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={
                    message.role === 'user'
                      ? 'max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-3 text-[13.5px] leading-relaxed text-white'
                      : 'max-w-[92%] rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3 text-[13.5px] leading-relaxed text-ink'
                  }
                >
                  {message.role === 'agent' && (
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                      <BotIcon className="h-3.5 w-3.5" aria-hidden /> STRANDPATH Guide
                    </p>
                  )}
                  <div className="space-y-2">
                    {message.text.split('\n\n').map((paragraph, paragraphIndex) => (
                      <p key={paragraphIndex}>
                        <RichText text={paragraph} />
                      </p>
                    ))}
                  </div>

                  {message.reply && message.reply.citations.length > 0 && (
                    <div className="mt-3 border-t border-line pt-2.5">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint">Sources used</p>
                      <ul className="mt-1 space-y-1">
                        {message.reply.citations.map((citation) => (
                          <li key={`${citation.title}-${citation.url ?? ''}`} className="text-[11.5px] text-muted">
                            {citation.url ? (
                              <a href={citation.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">
                                {citation.title}
                                <ExternalLinkIcon className="h-3 w-3" aria-hidden />
                              </a>
                            ) : (
                              citation.title
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {message.reply && (
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                      <span>Intent: {message.reply.intentLabel}</span>
                      <span>Confidence: {Math.round(message.reply.confidence * 100)}%</span>
                      {message.reply.limitation && <span className="text-warn">{message.reply.limitation}</span>}
                    </p>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3 text-[13px] text-muted">
                  Searching the local knowledge base…
                </div>
              </div>
            )}
          </div>

          {messages[messages.length - 1]?.reply?.followUps?.length ? (
            <div className="flex flex-wrap gap-1.5 border-t border-line px-4 py-2.5">
              {messages[messages.length - 1].reply!.followUps.map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  onClick={() => send(followUp)}
                  className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-muted transition-colors hover:border-brand-edge hover:text-brand"
                >
                  {followUp}
                </button>
              ))}
            </div>
          ) : null}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(question);
            }}
            className="border-t border-line p-3 sm:p-4"
          >
            <label htmlFor="agent-question" className="sr-only">Your question</label>
            <div className="flex items-end gap-2">
              <textarea
                id="agent-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    send(question);
                  }
                }}
                rows={2}
                maxLength={500}
                placeholder="Ask about a career, a college course, a track or your results…"
                className="sp-input min-h-[54px] flex-1 resize-none rounded-lg px-3.5 py-2.5 text-[14px] text-ink placeholder:text-faint"
              />
              <button
                type="submit"
                disabled={busy || question.trim().length < 3}
                aria-label="Send question"
                className="sp-btn-primary inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-lg disabled:opacity-50"
              >
                <SendIcon className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-faint">{question.length}/500 · Enter to send, Shift+Enter for a new line</p>
          </form>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
              <SparklesIcon className="h-4 w-4 text-brand" aria-hidden /> Try asking
            </p>
            <div className="mt-2 space-y-1.5">
              {AGENT_PROMPT_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => send(idea)}
                  className="block w-full rounded-lg border border-line px-3 py-2 text-left text-[12.5px] leading-snug text-muted transition-colors hover:border-brand-edge hover:text-brand"
                >
                  {idea}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
              <LockIcon className="h-4 w-4 text-brand" aria-hidden /> Private by design
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              Answers come from the local knowledge base and your own profile. No question is sent to an external AI service. This page does not
              store your conversation.
            </p>
            <p className="mt-2 text-[11px] text-faint">
              Model: {AGENT_INFO.method}. Version {AGENT_INFO.version}.
            </p>
          </Card>

          <Card className="p-4">
            <p className="text-[12px] font-semibold text-ink">How to read an answer</p>
            <ul className="mt-1.5 space-y-1 text-[12px] leading-relaxed text-muted">
              <li>• Suggestions are possibilities, not predictions.</li>
              <li>• Requirements come from schools, CHED, TESDA and PRC.</li>
              <li>• A low confidence figure means the knowledge base has no close record.</li>
              <li>• Ask your counselor before a final decision.</li>
            </ul>
          </Card>

          {profileNote && (
            <Card className="p-4 text-[12px] leading-relaxed text-warn">
              <AlertCircleIcon className="mr-1 inline h-3.5 w-3.5" aria-hidden />
              {profileNote}
            </Card>
          )}

          {!hasResults && (
            <Card className="p-4 text-[12px] leading-relaxed text-muted">
              Take the assessment to let the guide use your own interests and results. Until then, answers are general.
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
