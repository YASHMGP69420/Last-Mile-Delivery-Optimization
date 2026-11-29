import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Route,
  Bell,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../common/ThemeToggle';

interface AdminHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({ title, subtitle, actions }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="space-y-3 mb-4 md:space-y-4 md:mb-6">
      {/* 1. Compact Top Workspace Bar */}
      <header className="glass-surface rounded-xl px-3 py-2 md:px-4 md:py-2.5 flex items-center justify-between gap-2 md:gap-4 transition-colors sticky top-0 z-30 border border-slate-200/80 dark:border-slate-800/80">
        {/* Brand Logo & Role Indicator */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Route className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
          <div className="flex items-center gap-1.5">
            <h1 className="font-semibold text-sm tracking-tight text-slate-900 dark:text-slate-100">
              SmartRoute
            </h1>
            <span className="hidden sm:inline text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-normal">
              {user?.role === 'ADMIN' ? 'Admin' : 'Fleet Operations'}
            </span>
            {user?.isDemoData && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-normal">
                Demo
              </span>
            )}
          </div>
        </div>

        {/* Right Utility Cluster: Notifications, Theme Switch & Operator */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => navigate('/admin/notifications')}
            title="Alerts & Driver Incidents"
            aria-label="Open Alerts and Driver Incidents"
            className="spring-press flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-medium"
          >
            <Bell className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Alerts</span>
          </button>

          <div className="flex items-center">
            <ThemeToggle showLabel={false} className="sm:hidden" />
            <ThemeToggle showLabel={true} className="hidden sm:inline-flex" />
          </div>

          {user?.name && (
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 hidden sm:inline pl-1">
              {user.name}
            </span>
          )}
        </div>
      </header>

      {/* 2. Operations Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">
              {subtitle}
            </p>
          )}
        </div>

        {/* Page specific action buttons slot */}
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
};
