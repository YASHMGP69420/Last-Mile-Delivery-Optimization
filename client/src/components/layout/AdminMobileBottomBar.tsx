import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Layers,
  Package,
  Navigation,
  Menu,
} from 'lucide-react';
import { clsx } from 'clsx';

interface AdminMobileBottomBarProps {
  onOpenDrawer: () => void;
  isDrawerOpen?: boolean;
}

export const AdminMobileBottomBar: React.FC<AdminMobileBottomBarProps> = ({
  onOpenDrawer,
  isDrawerOpen = false,
}) => {
  const location = useLocation();

  const primaryTabs = [
    { label: 'Control', path: '/admin/control-center', icon: ShieldCheck },
    { label: 'Batches', path: '/admin/batches', icon: Layers },
    { label: 'Deliveries', path: '/admin/deliveries', icon: Package },
    { label: 'Tracking', path: '/admin/tracking', icon: Navigation },
  ];

  const secondaryPaths = [
    '/admin/analytics',
    '/admin/optimizer',
    '/admin/fleets',
    '/admin/drivers',
    '/admin/notifications',
    '/admin/users',
    '/admin/audit-logs',
  ];

  const isMoreActive = isDrawerOpen || secondaryPaths.some((p) => location.pathname.startsWith(p));

  return (
    <nav
      data-testid="admin-mobile-bottom-bar"
      aria-label="Mobile Navigation Dock"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 dark:bg-obsidian-900/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-obsidian-750 px-2 pt-1 pb-safe shadow-lg select-none"
    >
      <div className="flex items-center justify-around h-14">
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) =>
                clsx(
                  'flex flex-col items-center justify-center flex-1 h-full py-1 rounded-xl transition-all duration-150',
                  isActive
                    ? 'text-primary font-semibold'
                    : 'text-on-surface-variant dark:text-slate-400 hover:text-on-surface'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={clsx(
                      'w-9 h-7 rounded-full flex items-center justify-center transition-colors',
                      isActive ? 'bg-primary/10 text-primary' : ''
                    )}
                  >
                    <Icon className="w-4 h-4 stroke-[1.9]" />
                  </span>
                  <span className="text-[10px] tracking-tight mt-0.5 leading-none">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}

        {/* More Options / Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open More Navigation Options"
          aria-expanded={isDrawerOpen}
          className={clsx(
            'flex flex-col items-center justify-center flex-1 h-full py-1 rounded-xl transition-all duration-150 cursor-pointer',
            isMoreActive
              ? 'text-primary font-semibold'
              : 'text-on-surface-variant dark:text-slate-400 hover:text-on-surface'
          )}
        >
          <span
            className={clsx(
              'w-9 h-7 rounded-full flex items-center justify-center transition-colors relative',
              isMoreActive ? 'bg-primary/10 text-primary' : ''
            )}
          >
            <Menu className="w-4 h-4 stroke-[1.9]" />
            {isMoreActive && !isDrawerOpen && (
              <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-primary" />
            )}
          </span>
          <span className="text-[10px] tracking-tight mt-0.5 leading-none">More</span>
        </button>
      </div>
    </nav>
  );
};
