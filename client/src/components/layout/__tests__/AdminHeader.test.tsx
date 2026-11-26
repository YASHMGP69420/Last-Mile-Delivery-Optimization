import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminHeader } from '../AdminHeader';
import { useAuth } from '../../../context/AuthContext';

vi.mock('../../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../common/ThemeToggle', () => ({
  ThemeToggle: () => <div data-testid="theme-toggle" />,
}));

describe('AdminHeader Unslopping & Design System Compliance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as any).mockReturnValue({
      user: {
        id: 'admin-1',
        name: 'Alex Rivera',
        role: 'ADMIN',
        isDemoData: false,
      },
    });
  });

  const renderHeader = (props = { title: 'Fleet Control Center', subtitle: 'Live telemetry and hub dispatch' }) =>
    render(
      <MemoryRouter>
        <AdminHeader {...props} />
      </MemoryRouter>
    );

  it('renders brand title as unified solid text without split color gradient spans', () => {
    renderHeader();

    const brandHeading = screen.getByRole('heading', { level: 1, name: /SmartRoute/i });
    expect(brandHeading).toBeInTheDocument();
    expect(brandHeading.textContent).toBe('SmartRoute');
    // Ensure there is no split span with text-primary / font-bold inside brand heading
    const splitSpans = brandHeading.querySelectorAll('span.font-bold, span.text-primary');
    expect(splitSpans.length).toBe(0);
  });

  it('renders Lucide icons with uniform strokeWidth={1.5}', () => {
    const { container } = renderHeader();

    // Find all SVG icons in header
    const svgs = container.querySelectorAll('header svg');
    expect(svgs.length).toBeGreaterThanOrEqual(2); // Route and Bell

    svgs.forEach((svg) => {
      // Lucide renders stroke-width attribute on the SVG element
      expect(svg.getAttribute('stroke-width')).toBe('1.5');
    });
  });

  it('renders role indicator in clean sentence-case without uppercase tracked monospace', () => {
    renderHeader();

    const roleTag = screen.getByText('Admin');
    expect(roleTag).toBeInTheDocument();
    expect(roleTag.className).not.toContain('uppercase');
    expect(roleTag.className).not.toContain('font-mono');
    expect(roleTag.className).toContain('rounded-md');
  });

  it('renders Demo tag cleanly in sentence-case when isDemoData is true', () => {
    (useAuth as any).mockReturnValue({
      user: {
        id: 'admin-1',
        name: 'Alex Rivera',
        role: 'FLEET_OPERATOR',
        isDemoData: true,
      },
    });

    renderHeader();

    const demoTag = screen.getByText('Demo');
    expect(demoTag).toBeInTheDocument();
    expect(demoTag.className).not.toContain('uppercase');
    expect(demoTag.className).toContain('rounded-md');

    const operatorRoleTag = screen.getByText('Fleet Operations');
    expect(operatorRoleTag).toBeInTheDocument();
  });

  it('renders alert action button with concentric nested radius (rounded-md)', () => {
    renderHeader();

    const alertsButton = screen.getByRole('button', { name: /Open Alerts and Driver Incidents/i });
    expect(alertsButton).toBeInTheDocument();
    expect(alertsButton.className).toContain('rounded-md');
    expect(alertsButton.className).not.toContain('rounded-lg');
  });

  it('renders restrained typography for title, subtitle, and custom actions slot', () => {
    render(
      <MemoryRouter>
        <AdminHeader
          title="Telemetry Terminal"
          subtitle="Real-time vehicle status"
          actions={<button data-testid="dispatch-btn">Dispatch All</button>}
        />
      </MemoryRouter>
    );

    const titleHeading = screen.getByRole('heading', { level: 2, name: 'Telemetry Terminal' });
    expect(titleHeading).toBeInTheDocument();
    expect(titleHeading.className).toContain('font-semibold');
    expect(titleHeading.className).not.toContain('font-bold');

    expect(screen.getByText('Real-time vehicle status')).toBeInTheDocument();
    expect(screen.getByTestId('dispatch-btn')).toBeInTheDocument();
  });
});
