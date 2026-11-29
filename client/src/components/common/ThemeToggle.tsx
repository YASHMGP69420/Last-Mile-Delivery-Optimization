import React from 'react';
import { useTheme, Theme } from '../../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

export type { Theme };

export interface ThemeToggleProps {
  className?: string;
  variant?: 'switch' | 'segmented' | 'icon-only' | 'toggle';
  showLabel?: boolean;
}

/**
 * Standardized Dark / Light Mode Switch Toggle.
 * Uses the driver handheld cockpit switch design universally across the entire application.
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
  showLabel = true,
}) => {
  const { effectiveTheme, toggleTheme } = useTheme();
  const isDark = effectiveTheme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle dark mode"
      title={isDark ? 'Dark mode enabled — tap to switch to daylight mode' : 'Light mode enabled — tap to switch to dark mode'}
      onClick={toggleTheme}
      className={`inline-flex items-center gap-2 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-full cursor-pointer select-none ${className}`}
    >
      <span
        className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors duration-200 ${
          isDark
            ? 'bg-primary'
            : 'bg-surface-container border border-outline-variant'
        }`}
      >
        <span
          className={`inline-flex items-center justify-center w-4 h-4 rounded-full bg-surface-lowest shadow-sm transform transition-transform duration-200 ${
            isDark
              ? 'translate-x-6 text-primary'
              : 'translate-x-1 text-amber-500'
          }`}
        >
          {isDark ? (
            <Moon className="w-2.5 h-2.5" />
          ) : (
            <Sun className="w-2.5 h-2.5" />
          )}
        </span>
      </span>
      {showLabel && (
        <span className="text-[11px] font-mono font-semibold text-on-surface-variant min-w-[34px] text-left">
          {isDark ? 'Dark' : 'Light'}
        </span>
      )}
    </button>
  );
};
