import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeToggle } from '../ThemeToggle';
import { useTheme } from '../../../context/ThemeContext';

vi.mock('../../../context/ThemeContext', () => ({
  useTheme: vi.fn(),
}));

describe('ThemeToggle Handheld Switch', () => {
  const toggleTheme = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders switch in light mode with Light label and Sun indicator', () => {
    (useTheme as any).mockReturnValue({
      effectiveTheme: 'light',
      toggleTheme,
    });

    render(<ThemeToggle />);

    const switchBtn = screen.getByRole('switch');
    expect(switchBtn).toBeInTheDocument();
    expect(switchBtn).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Light')).toBeInTheDocument();

    fireEvent.click(switchBtn);
    expect(toggleTheme).toHaveBeenCalledTimes(1);
  });

  it('renders switch in dark mode with Dark label and Moon indicator', () => {
    (useTheme as any).mockReturnValue({
      effectiveTheme: 'dark',
      toggleTheme,
    });

    render(<ThemeToggle />);

    const switchBtn = screen.getByRole('switch');
    expect(switchBtn).toBeInTheDocument();
    expect(switchBtn).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Dark')).toBeInTheDocument();

    fireEvent.click(switchBtn);
    expect(toggleTheme).toHaveBeenCalledTimes(1);
  });

  it('can hide label when showLabel is false', () => {
    (useTheme as any).mockReturnValue({
      effectiveTheme: 'light',
      toggleTheme,
    });

    render(<ThemeToggle showLabel={false} />);

    expect(screen.getByRole('switch')).toBeInTheDocument();
    expect(screen.queryByText('Light')).not.toBeInTheDocument();
  });
});
