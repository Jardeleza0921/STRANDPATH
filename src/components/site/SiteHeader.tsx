import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogInIcon, MenuIcon, UserPlusIcon, XIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { useAuth } from '../../contexts/AuthContext';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/strands', label: 'Explore strands' },
  { to: '/careers', label: 'Careers' },
  { to: '/methodology', label: 'Methodology' },
  { to: '/about', label: 'About' }
];

/**
 * One header, one menu button, one drawer. The desktop links are hidden below
 * `lg`; there is no second mobile navigation row, so nothing is duplicated.
 */
export function SiteHeader() {
  const { user, loading } = useAuth();
  const home = user?.role === 'admin' ? '/admin' : '/app';
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  const accountActions = (full: boolean) =>
    loading ? null : user ? (
      <Button to={home} size={full ? 'lg' : 'sm'} full={full} onClick={close}>
        {user.role === 'student' ? 'My dashboard' : 'Admin area'}
      </Button>
    ) : (
      <div className={full ? 'grid gap-2' : 'flex items-center gap-2'}>
        <Button to="/login" variant="secondary" size={full ? 'lg' : 'sm'} full={full} onClick={close}>
          Sign in
          {full && <LogInIcon className="h-4 w-4" aria-hidden />}
        </Button>
        <Button to="/register" size={full ? 'lg' : 'sm'} full={full} onClick={close}>
          Start exploring
          {full && <UserPlusIcon className="h-4 w-4" aria-hidden />}
        </Button>
      </div>
    );

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-content items-center gap-3 px-4 sm:px-6 lg:h-[70px] lg:px-8">
        <Link
          to="/"
          className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          aria-label="StrandPath home"
        >
          <Logo />
        </Link>

        <nav aria-label="Main" className="ml-4 hidden items-center gap-0.5 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                [
                  'rounded-full px-3 py-2 text-[13px] transition-colors duration-150',
                  isActive
                    ? 'bg-brand-soft font-semibold text-brand-dark'
                    : 'text-muted hover:bg-surface2/70 hover:text-ink'
                ].join(' ')
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <ThemeSwitcher />
          </div>
          <div className="hidden lg:block">{accountActions(false)}</div>

          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors hover:border-brand/40 hover:text-brand-dark lg:hidden"
          >
            {open ? <XIcon className="h-[18px] w-[18px]" aria-hidden /> : <MenuIcon className="h-[18px] w-[18px]" aria-hidden />}
          </button>
        </div>
      </div>

    </header>

    {/* The drawer is a sibling of the header: `backdrop-blur` on the header
        would otherwise become the containing block for this fixed panel. */}
    {open && (
        <div id="site-mobile-nav" role="dialog" aria-modal="true" aria-label="Site menu" className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/55 backdrop-blur-sm"
          />
          <div
            ref={panelRef}
            tabIndex={-1}
            className="absolute inset-y-0 right-0 flex w-[320px] max-w-[88vw] flex-col overflow-y-auto border-l border-line bg-surface px-5 pb-6 pt-4 shadow-pop outline-none"
          >
            <div className="flex items-center justify-between gap-3">
              <Logo size={26} />
              <button
                type="button"
                onClick={() => {
                  close();
                  triggerRef.current?.focus();
                }}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line text-muted hover:border-brand/40 hover:text-ink"
              >
                <XIcon className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <nav aria-label="Site" className="mt-6 space-y-1">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={close}
                  className={({ isActive }) =>
                    [
                      'flex items-center justify-between rounded-md px-3 py-2.5 text-[14px] transition-colors',
                      isActive
                        ? 'bg-brand-soft font-semibold text-brand-dark'
                        : 'text-ink hover:bg-surface2/70'
                    ].join(' ')
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-5 border-t border-line pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">Appearance</p>
              <div className="mt-2.5">
                <ThemeSwitcher />
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-5">{accountActions(true)}</div>

            <p className="mt-auto pt-6 text-[11.5px] leading-relaxed text-faint">
              StrandPath offers guidance, not decisions. Your answers are yours to share.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
