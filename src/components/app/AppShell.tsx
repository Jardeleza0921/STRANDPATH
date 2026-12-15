import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  AwardIcon,
  BarChart3Icon,
  BotIcon,
  BriefcaseIcon,
  BookOpenIcon,
  GraduationCapIcon,
  ClipboardListIcon,
  CompassIcon,
  FlagIcon,
  HistoryIcon,
  HomeIcon,
  LayersIcon,
  LifeBuoyIcon,
  ListChecksIcon,
  LogOutIcon,
  MailWarningIcon,
  MenuIcon,
  MessageCircleIcon,
  RefreshCwIcon,
  BellIcon,
  RouteIcon,
  ScaleIcon,
  SettingsIcon,
  SparklesIcon,
  StarIcon,
  TrendingUpIcon,
  UserIcon,
  XIcon
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { useAuth } from '../../contexts/AuthContext';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { PortalNav, type PortalNavGroup } from '../nav/PortalNav';
import { PortalTopbar } from '../nav/PortalTopbar';
import { SignOutDialog } from '../ui/SignOutDialog';
import { lockBodyScroll, unlockBodyScroll } from '../../lib/scrollLock';
import { NotificationsButton } from '../nav/NotificationsButton';
import { Avatar } from '../ui/Avatar';

// Grouped so the sidebar never becomes a flat list of twelve unrelated links.
// Every entry is an existing route; nothing was renamed into a new behaviour.
const groups: PortalNavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    items: [{ to: '/app', label: 'Overview', icon: HomeIcon, end: true }]
  },
  {
    id: 'assessment',
    label: 'My assessment',
    items: [
      { to: '/app/assessment', label: 'Assessment overview', icon: ClipboardListIcon, end: true },
      { to: '/app/assessment/review', label: 'Assessment review', icon: ListChecksIcon },
      { to: '/app/results', label: 'My results', icon: CompassIcon },
      { to: '/app/post-assessment', label: 'Post-assessment', icon: RefreshCwIcon },
      { to: '/app/history', label: 'Assessment history', icon: HistoryIcon }
    ]
  },
  {
    id: 'explore',
    label: 'Explore my future',
    items: [
      { to: '/app/strands', label: 'Strand explorer', icon: LayersIcon, end: true },
      { to: '/app/strands/compare', label: 'Compare strands', icon: ScaleIcon },
      { to: '/app/pathways', label: 'Career pathways', icon: RouteIcon },
      { to: '/app/careers', label: 'Career directory', icon: BriefcaseIcon },
      { to: '/app/curriculum', label: 'Curriculum explorer', icon: BookOpenIcon },
      { to: '/app/development', label: 'Development journey', icon: FlagIcon }
    ]
  },
  {
    id: 'assistance',
    label: 'Strand assistance',
    items: [
      { to: '/app/guidance', label: 'Guidance assistant', icon: BotIcon },
      { to: '/app/program', label: 'Improvement program', icon: SparklesIcon, end: true },
      { to: '/app/activities', label: 'Recommended activities', icon: LayersIcon },
      { to: '/app/learning-guide', label: 'Learning guide', icon: BookOpenIcon }
    ]
  },
  {
    id: 'updates',
    label: 'Updates',
    // The notification bell shows announcements and all activity notices. The
    // full history page stays available for reading older notices.
    items: [{ to: '/app/notifications', label: 'Notifications', icon: BellIcon }]
  },
  {
    id: 'growth',
    label: 'My growth',
    items: [
      { to: '/app/academics', label: 'Academic growth', icon: TrendingUpIcon },
      { to: '/app/progress', label: 'My progress', icon: BarChart3Icon },
      { to: '/app/achievements', label: 'My achievements', icon: AwardIcon },
      { to: '/app/certificates', label: 'My certificates', icon: GraduationCapIcon }
    ]
  },
  {
    id: 'support',
    label: 'Feedback and support',
    items: [
      { to: '/app/feedback', label: 'Anonymous feedback', icon: StarIcon },
      { to: '/app/support', label: 'Get help', icon: LifeBuoyIcon, end: true },
      { to: '/app/support/requests', label: 'My requests', icon: MessageCircleIcon }
    ]
  },
  {
    id: 'account',
    label: 'My account',
    items: [
      { to: '/app/profile', label: 'My profile', icon: UserIcon },
      { to: '/app/settings', label: 'Settings', icon: SettingsIcon },
      { to: '/app/notifications', label: 'Notifications', icon: BellIcon }
    ]
  }
];

/** The current page title for the topbar, from the same grouped routes. */
function resolveTitle(pathname: string) {
  if (/^\/app\/assessment\/\d+\/q\//.test(pathname)) return 'Assessment questions';
  if (/^\/app\/assessment\/\d+\/review$/.test(pathname)) return 'Assessment review';
  if (/^\/app\/results\/\d+$/.test(pathname)) return 'Assessment results';
  if (pathname === '/app/strands/compare') return 'Compare strands';
  if (/^\/app\/strands\/.+$/.test(pathname)) return 'Strand detail';
  if (/^\/app\/program\/activities\/.+$/.test(pathname)) return 'Activity';
  if (pathname === '/app/announcements') return 'Announcements';
  const match = groups
    .flatMap((group) => group.items)
    .filter((item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0];
  return match?.label ?? 'Overview';
}

export function AppShell() {
  const { pathname } = useLocation();
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    setOpen(false);
  }, [pathname]);

  // While the drawer is open: lock page scroll, close on Escape, and move focus
  // into the drawer. Focus returns to the single menu button on close.
  useEffect(() => {
    if (!open) return undefined;
    lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    panelRef.current?.focus();
    return () => {
      unlockBodyScroll();
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);
  const initials = user?.name?.slice(0, 2).toUpperCase() ?? 'SP';
  const avatarData = profile?.avatarData ?? null;

  // `showBrand` is false inside the mobile drawer, where the header already
  // shows the logo directly above the panel.
  const sidebar = (showBrand: boolean) => (
    <div className="flex h-full flex-col">
      {showBrand && (
        <Link to="/app" className="px-1" aria-label="StrandPath dashboard" onClick={close}>
          <Logo size={26} inverted />
        </Link>
      )}
      <p
        className={`px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-panel-muted ${
          showBrand ? 'mt-4' : ''
        }`}
      >
        Student workspace
      </p>
      <div className="mt-3 px-0.5">
        <ThemeSwitcher onDark />
      </div>

      <PortalNav groups={groups} onNavigate={close} label="Student application" resetKey={open} />

      <div className="mt-3 border-t border-white/10 pt-3">
        {user?.role === 'admin' && (
          <Link to="/admin" onClick={close} className="sp-nav-item">
            <BarChart3Icon className="h-[17px] w-[17px] shrink-0" aria-hidden />
            Admin area
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            close();
            setSignOutOpen(true);
          }}
          className="sp-nav-item w-full text-left"
        >
          <LogOutIcon className="h-[17px] w-[17px] shrink-0" aria-hidden />
          Sign out
        </button>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-lg bg-white/10 px-3 py-3">
        {avatarData ? (
          <img src={avatarData} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
        ) : (
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-[12px] font-semibold text-panel-ink"
            aria-hidden
          >
            {initials}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-panel-ink">{user?.name}</p>
          <p className="truncate text-[11px] text-panel-muted">Student account</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-canvas">
      <aside className="sp-panel sticky top-0 hidden h-screen w-[258px] shrink-0 rounded-none border-y-0 border-l-0 px-4 py-5 lg:block">
        {sidebar(true)}
      </aside>

      {/* One overlay and one panel, rendered once. The header stays above both so
          its single button can always close the drawer again. */}
      {open && (
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Main navigation"
          className="fixed inset-0 z-40 lg:hidden"
        >
          <button
            type="button"
            aria-label="Close navigation"
            tabIndex={-1}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/60 backdrop-blur-sm"
            onClick={close}
          />
          <div
            ref={panelRef}
            tabIndex={-1}
            className="sp-panel absolute bottom-0 left-0 top-14 w-[280px] max-w-[85vw] overflow-y-auto rounded-none rounded-tr-lg p-4 outline-none"
          >
            {sidebar(false)}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <PortalTopbar
          scope="Student workspace"
          title={resolveTitle(pathname)}
          helpHref="/app/support"
          helpLabel="Get help"
          name={user?.name ?? 'Student'}
          subtitle="Student account"
          avatarData={avatarData}
          profileHref="/app/profile"
          links={[
            { to: '/app/settings', label: 'Settings', icon: SettingsIcon },
            { to: '/app/certificates', label: 'My certificates', icon: GraduationCapIcon }
          ]}
          onSignOut={() => setSignOutOpen(true)}
        />

        <header className="sp-panel sticky top-0 z-50 flex h-14 items-center justify-between gap-3 rounded-none border-x-0 border-t-0 px-3 sm:px-4 lg:hidden">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/10 text-panel-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {open ? <XIcon className="h-4 w-4" aria-hidden /> : <MenuIcon className="h-4 w-4" aria-hidden />}
          </button>
          <Link to="/app" aria-label="StrandPath dashboard" onClick={close} className="min-w-0">
            <Logo size={24} inverted />
          </Link>
          <div className="flex shrink-0 items-center gap-1.5">
            <NotificationsButton to="/app/notifications" />
            <Link
              to="/app/profile"
              onClick={close}
              aria-label="My profile"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 text-[11px] font-semibold text-panel-ink"
            >
              {avatarData ? <Avatar name={user?.name ?? 'Student'} src={avatarData} size="sm" className="ring-0" /> : initials}
            </Link>
          </div>
        </header>

        {user && !user.emailVerified && (
          <div className="border-b border-warn/25 bg-warn-soft px-4 py-2.5 text-[12.5px] text-warn sm:px-6">
            <Link to="/verify-email" className="inline-flex items-center gap-2 font-medium hover:underline">
              <MailWarningIcon className="h-4 w-4" aria-hidden />
              Confirm your email address to keep password recovery working. Open confirmation →
            </Link>
          </div>
        )}

        <main className="min-w-0 flex-1">
          <div className="sp-page">
            <Outlet />
          </div>
        </main>
      </div>

      <SignOutDialog open={signOutOpen} onClose={() => setSignOutOpen(false)} />
    </div>
  );
}
