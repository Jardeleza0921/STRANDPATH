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

/**
 * Grouped, expandable portal navigation shared by the student and admin
 * shells. Every item is a real route; the group holding the current page is
 * always expanded so the active item is never hidden.
 */
export function PortalNav({
  groups,
  onNavigate,
  label
}: {
  groups: PortalNavGroup[];
  onNavigate?: () => void;
  label: string;
}) {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // A route change (including a deep link or the browser's back button) must
  // reveal the group that contains the new page.
  const activeGroup = groups.find((group) =>
    group.items.some((item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)))
  );
  const activeGroupId = activeGroup?.id;
  useEffect(() => {
    if (!activeGroupId) return;
    setCollapsed((current) => (current[activeGroupId] ? { ...current, [activeGroupId]: false } : current));
  }, [activeGroupId, pathname]);

  return (
    <nav aria-label={label} className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
      {groups.map((group) => {
        const isOpen = !collapsed[group.id];
        return (
          <div key={group.id}>
            <button
              type="button"
              onClick={() => setCollapsed((current) => ({ ...current, [group.id]: isOpen }))}
              aria-expanded={isOpen}
              aria-controls={`nav-group-${group.id}`}
              className="flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1 text-left text-[10px] font-semibold uppercase tracking-[0.13em] text-panel-muted transition-colors hover:text-panel-ink"
            >
              <span>{group.label}</span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${isOpen ? '' : '-rotate-90'}`}
                aria-hidden
              />
            </button>
            {isOpen && (
              <div id={`nav-group-${group.id}`} className="mt-1 space-y-0.5">
                {group.items.map(({ to, label: itemLabel, icon: Icon, end }) => (
                  <NavLink key={`${group.id}-${to}`} to={to} end={end} onClick={onNavigate} className="sp-nav-item">
                    <Icon className="h-[17px] w-[17px] shrink-0" />
                    <span className="min-w-0 truncate">{itemLabel}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
