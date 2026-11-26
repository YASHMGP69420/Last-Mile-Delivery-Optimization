import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TrackingPage } from '../TrackingPage';
import { FleetApi, DeliveriesApi, TelemetryApi, apiClient } from '../../../api/client';
import { RoutesApi } from '../../../api/routeApi';
import { renderWithProviders, mockUsers } from '../../../test/test-utils';

vi.mock('../../../components/maps/InteractiveMap', () => ({
  default: () => <div data-testid="mock-interactive-map" />,
}));

vi.mock('../../../utils/socketClient', () => ({
  mountRealtimeSocket: vi.fn(() => () => {}),
}));

vi.mock('../../../hooks/useRealtimeCatchup', () => ({
  useRealtimeCatchup: vi.fn(),
}));

describe('TrackingPageUnslop Verification', () => {
  const mockVehicles = [
    {
      id: 'v-1',
      _id: 'v-1',
      vehicleId: 'OD-02-TRK-01',
      makeModel: 'Tata Ace Electric',
      type: 'Van',
      fuelType: 'Electric',
      capacityKg: 800,
      availability: 'IN_TRANSIT',
      assignedDriverId: 'd-1',
      batterySoC: 88,
    },
  ];

  const mockDrivers = [
    { id: 'd-1', _id: 'd-1', userId: { name: 'Alok Mohanty' }, licenseNumber: 'DL-OD02-01' },
  ];

  const mockTelemetryLive = [
    {
      vehicle: { id: 'v-1' },
      telemetry: {
        coordinates: [85.8245, 20.2961],
        accuracyMeters: 4.5,
        speedKmh: 34.2,
        headingDegrees: 180,
        batteryPercent: 88,
        timestamp: new Date().toISOString(),
        source: 'MOBILE_APP_GPS',
        isStale: false,
        lastSeenMinutesAgo: 0,
      },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('token', 'test-token');

    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return { data: { success: true, data: { user: mockUsers.admin } } } as any;
      }
      return { data: { success: true } } as any;
    });

    vi.spyOn(FleetApi, 'getVehicles').mockResolvedValue({
      success: true,
      data: { vehicles: mockVehicles as any, total: 1 },
    } as any);

    vi.spyOn(FleetApi, 'getDrivers').mockResolvedValue({
      success: true,
      data: { drivers: mockDrivers as any },
    } as any);

    vi.spyOn(DeliveriesApi, 'list').mockResolvedValue({
      success: true,
      data: { deliveries: [], total: 0 },
    } as any);

    vi.spyOn(RoutesApi, 'list').mockResolvedValue({
      success: true,
      data: { routes: [] },
    } as any);

    vi.spyOn(TelemetryApi, 'getLive').mockResolvedValue({
      success: true,
      data: { fleet: mockTelemetryLive },
    } as any);

    vi.spyOn(TelemetryApi, 'getAlerts').mockResolvedValue({
      success: true,
      data: { alerts: [] },
    } as any);
  });

  it('renders quiet telemetry metrics with sentence-case titles and tabular numbers', async () => {
    renderWithProviders(<TrackingPage />);

    await waitFor(() => {
      expect(screen.getByText('OD-02-TRK-01 — Tata Ace Electric')).toBeInTheDocument();
    });

    // Check sentence-case telemetry metric card headers
    expect(screen.getByText('Speed & movement')).toBeInTheDocument();
    expect(screen.getByText('GPS accuracy & heading')).toBeInTheDocument();
    expect(screen.getByText('Device battery')).toBeInTheDocument();
    expect(screen.getByText('Vehicle propulsion')).toBeInTheDocument();

    // Check tabular telemetry values
    expect(screen.getAllByText('34.2 km/h').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('88% Battery')).toBeInTheDocument();
  });
});
