import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminLayout } from '../AdminLayout';
import { useAuth } from '../../../context/AuthContext';

vi.mock('../../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../AdminSidebar', () => ({
  AdminSidebar: () => <div data-testid="mock-admin-sidebar" />,
}));

vi.mock('../AdminMobileBottomBar', () => ({
  AdminMobileBottomBar: ({ onOpenDrawer }: any) => (
    <div data-testid="mock-mobile-bottom-bar" onClick={onOpenDrawer} />
  ),
}));

vi.mock('../AdminMobileDrawer', () => ({
  AdminMobileDrawer: ({ isOpen }: any) => (
    <div data-testid="mock-mobile-drawer" data-open={isOpen} />
  ),
}));

describe('AdminLayout Responsive Shell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as any).mockReturnValue({
      user: {
        id: 'admin-1',
        name: 'Operations Lead',
        role: 'ADMIN',
      },
      isLoading: false,
    });
  });

  it('renders desktop sidebar and mobile bottom bar concurrently for responsive breakpoints', () => {
    render(
      <MemoryRouter initialEntries={['/admin/control-center']}>
        <AdminLayout />
      </MemoryRouter>
    );

    expect(screen.getByTestId('mock-admin-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('mock-mobile-bottom-bar')).toBeInTheDocument();
    expect(screen.getByTestId('mock-mobile-drawer')).toBeInTheDocument();
  });
});
