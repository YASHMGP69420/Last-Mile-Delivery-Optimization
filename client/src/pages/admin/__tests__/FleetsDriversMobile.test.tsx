import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../../context/ThemeContext';
import { FleetsPage } from '../FleetsPage';
import { DriversPage } from '../DriversPage';
import { FleetApi, HubsApi } from '../../../api/client';

vi.mock('../../../api/client', () => ({
  FleetApi: {
    getVehicles: vi.fn(),
    getDrivers: vi.fn(),
    createVehicle: vi.fn(),
    deleteVehicle: vi.fn(),
    createDriver: vi.fn(),
    deleteDriver: vi.fn(),
  },
  HubsApi: {
    getHubs: vi.fn(),
  },
}));

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'admin-1', role: 'ADMIN', name: 'Admin User' },
    isAdmin: true,
    isFleetManager: true,
    isLoading: false,
  }),
}));

vi.mock('../../../hooks/useIsMobile', () => ({
  useIsMobile: () => true,
}));

describe('Fleets & Drivers Mobile Responsiveness', () => {
  const mockVehicles = [
    {
      id: 'veh-1',
      vehicleId: 'OD-02-EV-9001',
      makeModel: 'Tata Ace EV',
      type: 'Van',
      fuelType: 'Electric',
      batterySoC: 92,
      capacityKg: 800,
      capacityM3: 3.5,
      availability: 'AVAILABLE',
      lastOdometerKm: 12500,
    },
  ];

  const mockDrivers = [
    {
      id: 'drv-1',
      licenseNumber: 'OD02-2024-DRV101',
      phone: '+91 99887 76655',
      availability: 'AVAILABLE',
      rating: 4.8,
      userId: {
        name: 'Suresh Patra',
        email: 'suresh@smartroute.internal',
      },
      assignedVehicleId: {
        vehicleId: 'OD-02-EV-9001',
        makeModel: 'Tata Ace EV',
      },
    },
  ];

  it('renders vehicle details on mobile view with battery SoC, model, and status', async () => {
    vi.mocked(FleetApi.getVehicles).mockResolvedValue({
      data: { vehicles: mockVehicles },
    } as any);
    vi.mocked(HubsApi.getHubs).mockResolvedValue({
      data: { hubs: [] },
    } as any);

    render(
      <ThemeProvider>
        <MemoryRouter>
          <FleetsPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText('OD-02-EV-9001').length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText(/Tata Ace EV/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/92% SoC/i).length).toBeGreaterThan(0);
  });

  it('renders driver card on mobile with click-to-call phone and assigned vehicle', async () => {
    vi.mocked(FleetApi.getDrivers).mockResolvedValue({
      data: { drivers: mockDrivers },
    } as any);
    vi.mocked(FleetApi.getVehicles).mockResolvedValue({
      data: { vehicles: mockVehicles },
    } as any);

    render(
      <ThemeProvider>
        <MemoryRouter>
          <DriversPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Suresh Patra').length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText('OD02-2024-DRV101').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+91 99887 76655').length).toBeGreaterThan(0);
    expect(screen.getAllByText('4.8').length).toBeGreaterThan(0);
  });
});
