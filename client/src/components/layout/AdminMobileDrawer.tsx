import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  X,
  Route,
  BarChart3,
  Truck,
  Users,
  Bell,
  UserCog,
  FileText,
  LogOut,
  ShieldCheck,
  Package,
  Layers,
  Navigation,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../common/ThemeToggle';
import { clsx } from 'clsx';

interface AdminMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminMobileDrawer: React.FC<AdminMobileDrawerProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  // Handle escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const coreRoutes = [
    { label: 'Control Center', path: '/admin/control-center', icon: ShieldCheck },
    { label: 'Dispatch Batches', path: '/admin/batches', icon: Layers },
    { label: 'Deliveries Manifest', path: '/admin/deliveries', icon: Package },
    { label: 'Live Telemetry', path: '/admin/tracking', icon: Navigation },
  ];

  const secondaryRoutes = [
    { label: 'Route Optimizer', path: '/admin/optimizer', icon: Route },
    { label: 'Analytics & Savings', path: '/admin/analytics', icon: BarChart3 },
    { label: 'Fleet Vehicles', path: '/admin/fleets', icon: Truck },
    { label: 'Driver Roster', path: '/admin/drivers', icon: Users },
    { label: 'Alerts & Incidents', path: '/admin/notifications', icon: Bell },
  ];

  const adminRoutes = [
    { label: 'User Management', path: '/admin/users', icon: UserCog },
    { label: 'Audit Trail', path: '/admin/audit-logs', icon: FileText },
  ];

  const renderLink = (item: { label: string; path: string; icon: any }) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={onClose}
        className={({ isActive }) =>
          clsx(
            'flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors',
            isActive
              ? 'bg-primary text-white font-semibold shadow-xs'
              : 'text-on-surface-variant dark:text-slate-300 hover:text-on-surface hover:bg-slate-100 dark:hover:bg-obsidian-800'
          )
        }
      >
        <span className="w-5 h-5 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 stroke-[1.8]" />
        </span>
        <span className="truncate">{item.label}</span>
      </NavLink>
    );
  };

  return (
    <div
      data-testid="admin-mobile-drawer"
      className="fixed inset-0 z-50 md:hidden flex flex-col justify-end"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-Up Sheet Container */}
      <div className="relative w-full max-h-[85vh] bg-surface-lowest dark:bg-obsidian-900 border-t border-slate-200/80 dark:border-obsidian-750 rounded-t-2xl shadow-2xl flex flex-col z-10 overflow-hidden animate-in slide-in-from-bottom duration-250 ease-out select-none">
        {/* Handlebar & Header */}
        <div className="pt-2 px-4 pb-2 border-b border-slate-200/60 dark:border-obsidian-750 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary" />
            <span className="text-xs font-semibold text-on-surface">Operations Menu</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-slate-100 dark:hover:bg-obsidian-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4 overscroll-contain">
          {/* Quick Jump Core Items */}
          <div>
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-on-surface-variant/70 px-2 block mb-1">
              Core Dispatch
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {coreRoutes.map(renderLink)}
            </div>
          </div>

          {/* Operations & Secondary Routes */}
          <div>
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-on-surface-variant/70 px-2 block mb-1">
              Fleet & Planning
            </span>
            <div className="space-y-1">
              {secondaryRoutes.map(renderLink)}
            </div>
          </div>

          {/* Super Admin Exclusive */}
          {isAdmin && (
            <div>
              <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-on-surface-variant/70 px-2 block mb-1">
                Administration & Audit
              </span>
              <div className="space-y-1">
                {adminRoutes.map(renderLink)}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Drawer Footer: Theme Switch & Sign Out */}
        <div className="p-3 bg-surface-low dark:bg-obsidian-950 border-t border-slate-200/60 dark:border-obsidian-750 flex items-center justify-between gap-3 safe-area-pb">
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              logout();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
