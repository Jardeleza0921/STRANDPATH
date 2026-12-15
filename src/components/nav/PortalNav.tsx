import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDownIcon } from 'lucide-react';

export type PortalNavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
};

export type PortalNavGroup = {
  id: string;
  label: string;
  items: PortalNavItem[];
};

function matches(pathname: string, item: PortalNavItem) {
  return item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
}

/**
 * Grouped, expandable portal navigation shared by the student and admin
 * shells.
 *
 * Tree rule: every section starts collapsed. A section opens only when the
 * reader selects its heading. A route change never expands a section, so a
 * simple page change cannot leave the panel crowded. When the panel closes and
 * opens again (`resetKey` changes), every section returns to collapsed. The
 * section that holds the current page shows a small marker while collapsed,
 * so the active area stays visible without opening the whole tree.
 */
export function PortalNav({
  groups,
  onNavigate,
  label,
  resetKey
}: {
  groups: PortalNavGroup[];
  onNavigate?: () => void;
  label: string;
  resetKey?: string | number | boolean;
}) {
  const { pathname } = useLocation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  // Collapse everything again when the panel is closed or reopened.
  useEffect(() => {
    setOpenGroups({});
  }, [resetKey]);

  return (
    <nav aria-label={label} className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
      {groups.map((group) => {
        const isOpen = Boolean(openGroups[group.id]);
        const hasActive = group.items.some((item) => matches(pathname, item));
        const panelId = `nav-group-${group.id}`;
        return (
          <div key={group.id}>
            <button
              type="button"
              onClick={() => setOpenGroups((current) => ({ ...current, [group.id]: !current[group.id] }))}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className={`flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1.5 text-left text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 motion-reduce:transition-none ${
                hasActive ? 'text-panel-ink' : 'text-panel-muted hover:text-panel-ink'
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-opacity duration-150 motion-reduce:transition-none ${
                    hasActive ? 'bg-brand opacity-100' : 'opacity-0'
                  }`}
                />
                <span className="truncate">{group.label}</span>
              </span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                  isOpen ? '' : '-rotate-90'
                }`}
                aria-hidden
              />
            </button>
            <div
              id={panelId}
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
              aria-hidden={!isOpen}
            >
              <div className="overflow-hidden">
                <div className="mt-1 space-y-0.5 pb-1">
                  {group.items.map(({ to, label: itemLabel, icon: Icon, end }) => (
                    <NavLink
                      key={`${group.id}-${to}`}
                      to={to}
                      end={end}
                      onClick={onNavigate}
                      tabIndex={isOpen ? undefined : -1}
                      className="sp-nav-item"
                    >
                      <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden />
                      <span className="min-w-0 truncate">{itemLabel}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
