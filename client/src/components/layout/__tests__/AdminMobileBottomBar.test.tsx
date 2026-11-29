import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminMobileBottomBar } from '../AdminMobileBottomBar';

describe('AdminMobileBottomBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderBottomBar = (props = { onOpenDrawer: vi.fn(), isDrawerOpen: false }, initialRoute = '/admin/control-center') =>
    render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <AdminMobileBottomBar {...props} />
      </MemoryRouter>
    );

  it('renders 4 core navigation tabs plus More button', () => {
    const onOpenDrawer = vi.fn();
    renderBottomBar({ onOpenDrawer, isDrawerOpen: false });

    expect(screen.getByRole('link', { name: /Control/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Batches/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Deliveries/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Tracking/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open More Navigation Options/i })).toBeInTheDocument();
  });

  it('fires onOpenDrawer callback when More button is tapped', () => {
    const onOpenDrawer = vi.fn();
    renderBottomBar({ onOpenDrawer, isDrawerOpen: false });

    const moreBtn = screen.getByRole('button', { name: /Open More Navigation Options/i });
    fireEvent.click(moreBtn);

    expect(onOpenDrawer).toHaveBeenCalledTimes(1);
  });

  it('shows active styling when current route matches a core tab', () => {
    renderBottomBar({ onOpenDrawer: vi.fn(), isDrawerOpen: false }, '/admin/batches');

    const batchesLink = screen.getByRole('link', { name: /Batches/i });
    expect(batchesLink.className).toContain('text-primary');
  });

  it('shows active indicator on More button when on a secondary route', () => {
    renderBottomBar({ onOpenDrawer: vi.fn(), isDrawerOpen: false }, '/admin/analytics');

    const moreBtn = screen.getByRole('button', { name: /Open More Navigation Options/i });
    expect(moreBtn.className).toContain('text-primary');
  });
});
