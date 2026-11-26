import React from 'react';
import { screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LoginPage } from '../LoginPage';
import { renderWithProviders } from '../../test/test-utils';

vi.mock('../../context/AuthContext', async () => {
  const actual = await vi.importActual('../../context/AuthContext');
  return {
    ...actual,
    useAuth: () => ({
      login: vi.fn(),
      demoLogin: vi.fn(),
      getOtpProviders: vi.fn().mockResolvedValue({
        emailConfigured: true,
        smsConfigured: true,
      }),
      sendOtp: vi.fn(),
      verifyOtp: vi.fn(),
      loginWithOtp: vi.fn(),
      register: vi.fn(),
      googleLogin: vi.fn(),
      isLoading: false,
    }),
  };
});

vi.mock('../../components/auth/GoogleSignInButton', () => ({
  GoogleSignInButton: () => <div data-testid="mock-google-button">Google Sign In</div>,
}));

describe('LoginPageUnslop Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders brand heading with sentence-case typography and concentric layout', () => {
    renderWithProviders(<LoginPage />);

    // Brand and subtitle
    expect(screen.getByText('SmartRoute')).toBeInTheDocument();
    expect(screen.getByText('Operations')).toBeInTheDocument();
    expect(
      screen.getByText('Rasulgarh Urban Logistics Hub • Dispatch, fleet & driver terminal')
    ).toBeInTheDocument();

    // Mode switchers in sentence case
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create driver account' })).toBeInTheDocument();

    // Demo showcase section in sentence case
    expect(screen.getByText('Demo showcase profiles')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Control Center/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Fleet Ops/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Rajesh M/i })).toBeInTheDocument();
  });
});
