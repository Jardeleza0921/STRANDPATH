import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDownIcon, LogInIcon, MenuIcon, UserPlusIcon, XIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { useAuth } from '../../contexts/AuthContext';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';

type SiteLink = { to: string; label: string; end?: boolean };

const homeLinks: SiteLink[] = [
  { to: '/', label: 'Overview', end: true },
  { to: '/what-is-strandpath', label: 'What is STRANDPATH?' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/why-reflection', label: 'Why Self-Reflection Matters' },
  { to: '/philosophy', label: 'Guidance Philosophy' },
  { to: '/get-started', label: 'Get Started' }
];

const exploreLinks: SiteLink[] = [
  { to: '/strands', label: 'Strands' },
  { to: '/careers', label: 'Career Pathways' },
  { to: '/methodology', label: 'Methodology' },
  { to: '/about', label: 'About' }
];

const accountLinks: SiteLink[] = [
  { to: '/login', label: 'Sign In' },
  { to: '/register', label: 'Register' }
];

const groups = [
  { id: 'home', label: 'Home', links: homeLinks },
  { id: 'explore', label: 'Explore', links: exploreLinks },
  { id: 'account', label: 'Account', links: accountLinks }
];

/**
 * One header, one menu button (left), one left-hand drawer. The desktop
 * navigation uses expandable submenus instead of a single scrolling page;
 * below `lg` the same links live in the drawer, with no second copy anywhere.
 */
export function SiteHeader() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const home = user?.role === 'admin' ? '/admin' : '/app';
  const [open, setOpen] = useState(false);
  const [desktopMenu, setDesktopMenu] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ home: true, explore: true, account: true });
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const desktopNavRef = useRef<HTMLDivElement | null>(null);

  // Close every menu on navigation so nothing stays open over the new page.
  useEffect(() => {
    setOpen(false);
    setDesktopMenu(null);
  }, [pathname]);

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

  useEffect(() => {
    if (!desktopMenu) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (desktopNavRef.current && !desktopNavRef.current.contains(event.target as Node)) setDesktopMenu(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDesktopMenu(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [desktopMenu]);

  const close = () => setOpen(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'flex items-center justify-between rounded-md px-3 py-2 text-[13.5px] transition-colors',
      isActive ? 'bg-brand-soft font-semibold text-brand-dark' : 'text-ink hover:bg-surface2/70'
    ].join(' ');

  const desktopSubmenu = (id: string, label: string, links: SiteLink[]) => {
    const expanded = desktopMenu === id;
    const groupActive = links.some((link) => (link.end ? pathname === link.to : pathname.startsWith(link.to)));
    return (
      <div key={id} className="relative">
        <button
          type="button"
          onClick={() => setDesktopMenu(expanded ? null : id)}
          aria-expanded={expanded}
          aria-haspopup="true"
          className={[
            'inline-flex items-center gap-1 rounded-full px-3 py-2 text-[13px] transition-colors duration-150',
            groupActive || expanded ? 'bg-brand-soft font-semibold text-brand-dark' : 'text-muted hover:bg-surface2/70 hover:text-ink'
          ].join(' ')}
        >
          {label}
          <ChevronDownIcon
            className={`h-3.5 w-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        {expanded && (
          <div className="absolute left-0 top-[calc(100%+8px)] w-[248px] overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-pop">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  [
                    'block rounded-md px-3 py-2 text-[13px] transition-colors',
                    isActive ? 'bg-brand-soft font-semibold text-brand-dark' : 'text-muted hover:bg-surface2/70 hover:text-ink'
                  ].join(' ')
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    );
  };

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
          {/* The single mobile menu button. It sits on the left and opens the
              left-hand drawer below. */}
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors hover:border-brand/40 hover:text-brand-dark lg:hidden"
          >
            {open ? <XIcon className="h-[18px] w-[18px]" aria-hidden /> : <MenuIcon className="h-[18px] w-[18px]" aria-hidden />}
          </button>

          <Link
            to="/"
            className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            aria-label="StrandPath home"
          >
            <Logo />
          </Link>

          <div ref={desktopNavRef} className="ml-4 hidden items-center gap-0.5 lg:flex">
            <nav aria-label="Public site" className="flex items-center gap-0.5">
              {desktopSubmenu('home', 'Home', homeLinks)}
              {desktopSubmenu('explore', 'Explore', exploreLinks)}
              {desktopSubmenu('account', 'Account', accountLinks)}
            </nav>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>
            <div className="hidden lg:block">{accountActions(false)}</div>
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
            className="absolute inset-y-0 left-0 flex w-[320px] max-w-[88vw] flex-col overflow-y-auto border-r border-line bg-surface px-5 pb-6 pt-4 shadow-pop outline-none"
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

            <nav aria-label="Site" className="mt-6 space-y-4">
              {groups.map((group) => {
                const expanded = openGroups[group.id] ?? true;
                return (
                  <div key={group.id}>
                    <button
                      type="button"
                      onClick={() => setOpenGroups((current) => ({ ...current, [group.id]: !expanded }))}
                      aria-expanded={expanded}
                      aria-controls={`site-group-${group.id}`}
                      className="flex w-full items-center justify-between gap-2 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-faint"
                    >
                      {group.label}
                      <ChevronDownIcon
                        className={`h-3.5 w-3.5 transition-transform duration-150 ${expanded ? '' : '-rotate-90'}`}
                        aria-hidden
                      />
                    </button>
                    {expanded && (
                      <div id={`site-group-${group.id}`} className="mt-1 space-y-0.5">
                        {group.links.map((link) => (
                          <NavLink key={link.to} to={link.to} end={link.end} onClick={close} className={linkClass}>
                            {link.label}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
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
