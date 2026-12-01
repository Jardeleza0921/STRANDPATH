import React from 'react';
import { CheckCircle2Icon, LockIcon, SparklesIcon } from 'lucide-react';

/**
 * Shared shell for the authentication pages. The public header (and its
 * branding, theme controls and navigation) comes from SiteLayout, so this
 * frame only supplies the page heading and the card around the form.
 */
export function AuthFrame({
  eyebrow,
  title,
  description,
  children,
  wide
}: {
  eyebrow: string;
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-content px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
      <div
        className={`grid gap-8 lg:items-start ${
          wide ? 'lg:grid-cols-[minmax(0,1fr)_560px]' : 'lg:grid-cols-[minmax(0,1fr)_460px]'
        }`}
      >
        <div className="sp-hero hidden p-9 lg:block">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--hero-accent)]">
            {eyebrow}
          </p>
          <h1 className="mt-3 max-w-md font-display text-[34px] font-bold leading-[1.14] text-panel-ink">{title}</h1>
          <p className="mt-4 max-w-md text-[14px] leading-relaxed text-panel-muted">{description}</p>

          <ul className="mt-9 space-y-3.5 border-t border-white/10 pt-8">
            {[
              { icon: LockIcon, text: 'Passwords are hashed on the server. Sessions use an HTTP-only cookie.' },
              {
                icon: CheckCircle2Icon,
                text: 'Only you and the authorised system administrator can see your records. Administrator access is logged.'
              },
              {
                icon: SparklesIcon,
                text: 'Your assessment results never lock you into a strand. The choice stays yours.'
              }
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-[12.5px] leading-relaxed text-panel-muted">
                <span
                  aria-hidden
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10"
                >
                  <Icon className="h-3.5 w-3.5 text-panel-ink" />
                </span>
                {text}
              </li>
            ))}
          </ul>

          <p className="mt-9 text-[11.5px] text-panel-muted">StrandPath offers guidance, not decisions.</p>
        </div>

        <div className="min-w-0">
          <div className="mb-4 lg:hidden">
            <p className="sp-eyebrow">{eyebrow}</p>
            <h1 className="mt-2 font-display text-[26px] font-bold leading-[1.18] text-ink">{title}</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{description}</p>
          </div>

          <div className="sp-card p-6 shadow-card sm:p-8">{children}</div>

          <p className="mt-4 text-center text-[11.5px] leading-relaxed text-faint">
            StrandPath offers guidance, not decisions.
          </p>
        </div>
      </div>
    </div>
  );
}
