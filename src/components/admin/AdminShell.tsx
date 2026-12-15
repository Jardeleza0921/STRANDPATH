import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  ActivityIcon,
  BellIcon,
  BarChart3Icon,
  BuildingIcon,
  ClipboardListIcon,
  DatabaseIcon,
  FileClockIcon,
  LayoutDashboardIcon,
  LayersIcon,
  LifeBuoyIcon,
  LogOutIcon,
  MegaphoneIcon,
  MenuIcon,
  MessageSquareIcon,
  SettingsIcon,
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

const groups: PortalNavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { to: '/admin', label: 'System overview', icon: LayoutDashboardIcon, end: true },
      { to: '/admin/analytics', label: 'Aggregate analytics', icon: BarChart3Icon },
      { to: '/admin/schools', label: 'School adoption', icon: BuildingIcon }
    ]
  },
  {
    id: 'engagement',
    label: 'Student engagement',
    items: [
      { to: '/admin/feedback', label: 'Anonymous feedback', icon: MessageSquareIcon },
      { to: '/admin/tickets', label: 'Support inbox', icon: LifeBuoyIcon },
      { to: '/admin/notifications', label: 'Notifications', icon: BellIcon }
    ]
  },
  {
    id: 'content',
    label: 'Learning content',
    items: [
      { to: '/admin/questionnaire', label: 'Questionnaires', icon: ClipboardListIcon },
      { to: '/admin/activities', label: 'Activity management', icon: ActivityIcon },
      { to: '/admin/strands', label: 'Strand and pathway management', icon: LayersIcon },
      { to: '/admin/knowledge', label: 'Knowledge base', icon: DatabaseIcon }
    ]
  },
  {
    id: 'communication',
    label: 'Communication',
    items: [{ to: '/admin/announcements', label: 'Updates & announcements', icon: MegaphoneIcon }]
  },
  {
    id: 'system',
    label: 'System administration',
    items: [
      { to: '/admin/settings', label: 'System settings', icon: SettingsIcon },
      { to: '/admin/logs', label: 'Administrative logs', icon: FileClockIcon }
    ]
  }
];

/** The current page title for the topbar, from the same grouped routes. */
function resolveTitle(pathname: string) {
  const match = groups
    .flatMap((group) => group.items)
    .filter((item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0];
  return match?.label ?? 'Overview';
}

/**
 * Administration shell. Rendered once per page, with exactly one mobile menu
 * button, one drawer panel and one overlay — the same pattern as AppShell.
 */
export function AdminShell() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    setOpen(false);
  }, [pathname]);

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

  // `showBrand` is false inside the mobile drawer, where the header already
  // shows the logo directly above the panel.
  const sidebar = (showBrand: boolean) => (
    <div className="flex h-full flex-col">
      {showBrand && (
        <Link to="/admin" className="px-1" aria-label="STRANDPATH administration" onClick={close}>
          <Logo size={26} inverted />
        </Link>
      )}
      <p
        className={`px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-panel-muted ${
          showBrand ? 'mt-4' : ''
        }`}
      >
        Administration
      </p>
      <div className="mt-3 px-0.5">
        <ThemeSwitcher onDark />
      </div>

      <PortalNav groups={groups} onNavigate={close} label="Administration" resetKey={open} />

      <div className="mt-3 border-t border-white/10 pt-3">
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
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-[12px] font-semibold text-panel-ink"
          aria-hidden
        >
          {user?.name?.slice(0, 2).toUpperCase() ?? 'AD'}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-panel-ink">{user?.name}</p>
          <p className="mt-0.5 truncate text-[11px] text-panel-muted">Administrator</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-canvas">
      <aside className="sp-panel sticky top-0 hidden h-screen w-[258px] shrink-0 rounded-none border-y-0 border-l-0 px-4 py-5 lg:block">
        {sidebar(true)}
      </aside>

      {/* One overlay, one panel. The header sits above both so its single
          button can always close the drawer again. */}
      {open && (
        <div
          id="admin-mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Administration navigation"
          className="fixed inset-0 z-40 lg:hidden"
        >
          <button
            type="button"
            aria-label="Close navigation"
            tabIndex={-1}
            onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/60 backdrop-blur-sm"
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
          scope="Administration"
          title={resolveTitle(pathname)}
          helpHref="/admin/tickets"
          helpLabel="Support inbox"
          name={user?.name ?? 'Administrator'}
          subtitle="Administrator"
          profileHref="/admin/settings"
          profileLabel="System settings"
          profileIcon={SettingsIcon}
          links={[{ to: '/admin/announcements', label: 'Updates & announcements', icon: MegaphoneIcon }]}
          onSignOut={() => setSignOutOpen(true)}
        />

        <header className="sp-panel sticky top-0 z-50 flex h-14 items-center justify-between gap-3 rounded-none border-x-0 border-t-0 px-3 sm:px-4 lg:hidden">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-controls="admin-mobile-nav"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/10 text-panel-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {open ? <XIcon className="h-4 w-4" aria-hidden /> : <MenuIcon className="h-4 w-4" aria-hidden />}
          </button>
          <Link to="/admin" aria-label="STRANDPATH administration" onClick={close} className="min-w-0">
            <Logo size={24} inverted />
          </Link>
          <div className="flex shrink-0 items-center gap-1.5">
            <NotificationsButton to="/admin/notifications" />
            <Link
              to="/admin/settings"
              onClick={close}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold text-panel-ink"
              aria-label="Administrator settings"
            >
              {user?.name?.slice(0, 2).toUpperCase() ?? 'AD'}
            </Link>
          </div>
        </header>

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
