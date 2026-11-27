import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AnalyticsPage } from '../AnalyticsPage';
import { AdminApi, DeliveriesApi } from '../../../api/client';
import { renderWithProviders, mockUsers } from '../../../test/test-utils';

vi.mock('../../../utils/socketClient', () => ({
  mountRealtimeSocket: vi.fn(() => () => {}),
}));

vi.mock('../../../hooks/useRealtimeCatchup', () => ({
  useRealtimeCatchup: vi.fn(),
}));

describe('AnalyticsPageUnslop Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('token', 'mock-admin-token');

    vi.spyOn(AdminApi, 'getAnalytics').mockResolvedValue({
      success: true,
      data: {
        totalDeliveries: 24,
        completedDeliveries: 18,
        activeDeliveries: 6,
        failedDeliveries: 0,
        unassignedDeliveries: 0,
        hasResolvedDeliveries: true,
        deliveryCompletionRatePct: 75.0,
        onTimeDeliveryRatePct: 94.4,
        averageDeliveryTimeMin: 21.0,
        avgPlannedStopDurationMin: 7.5,
        totalOperatingCostInr: 3800,
        fuelCostPerDeliveryInr: 42,
        routeEfficiencyScorePct: 91.2,
        costEfficiencyPct: 16.4,
        vehicleUtilizationRatePct: 80.0,
        cargoLoadPct: 78.0,
        activeCargoKg: 400,
        activeCapacityKg: 500,
        totalWeightKg: 950,
        totalCo2AvoidedKg: 41.2,
        totalDistanceSavedKm: 48.0,
        fuelSavedInr: 1400,
        fuelSavedLitres: 14.5,
        energySavedKwh: 18.0,
        plannedVsActual: {
          plannedBaselineDistanceKm: 200,
          plannedOptimizedDistanceKm: 152,
          plannedFuelLitres: 16,
          plannedEnergyKwh: 20,
          plannedBaselineFuelLitres: 22,
          plannedCostInr: 1950,
          actualDistanceKm: 150,
          actualFuelLitres: 15.8,
          actualAvgBatteryUsedPct: 30,
          completedShiftsCount: 3,
          executedRoutesCount: 3,
          distanceVarianceKm: -2,
        },
        zoneBreakdown: [{ zone: 'Saheed Nagar', count: 14, pct: 58.3 }],
        propulsionBreakdown: { electric: 3, diesel: 2, petrol: 1 },
        counts: {
          totalVehicles: 6,
          availableVehicles: 2,
          maintenanceVehicles: 0,
          nonRetiredVehicles: 6,
          activeVehicles: 4,
          nonDraftRoutesCount: 3,
        },
      } as any,
    });

    vi.spyOn(DeliveriesApi, 'list').mockResolvedValue({
      success: true,
      data: { deliveries: [] },
    } as any);
  });

  it('renders sentence-case KPI headings, tabular numbers, and calm live-stream indicator without idle pulse', async () => {
    renderWithProviders(<AnalyticsPage />, { user: mockUsers.admin });

    await waitFor(() => {
      expect(screen.getByTestId('kpi-totalRoutes')).toBeInTheDocument();
    });

    // Verify sentence-case KPI labels
    expect(screen.getByText('Total consignments')).toBeInTheDocument();
    expect(screen.getByText('Completed (POD)')).toBeInTheDocument();
    expect(screen.getByText('Active transit')).toBeInTheDocument();
    expect(screen.getByText('On-time SLA')).toBeInTheDocument();
    expect(screen.getByText('Est. operating cost')).toBeInTheDocument();
    expect(screen.getByText('CO₂ saved')).toBeInTheDocument();

    // Verify section headings in sentence case
    expect(screen.getByText('PRD fleet efficiency KPIs')).toBeInTheDocument();
    expect(screen.getByText('Planned vs. actual performance')).toBeInTheDocument();
    expect(screen.getByText('Consignment density by urban zone')).toBeInTheDocument();
    expect(screen.getByText('Fleet propulsion breakdown')).toBeInTheDocument();

    // Verify live stream indicator has no animate-pulse or animate-ping
    const liveIndicator = screen.getByTestId('live-sync-indicator');
    expect(liveIndicator.innerHTML).not.toContain('animate-pulse');
    expect(liveIndicator.innerHTML).not.toContain('animate-ping');

    // Verify tabular-nums on KPI values
    const kpiValues = screen.getAllByTestId('kpi-value');
    kpiValues.forEach((el) => {
      expect(el.className).toContain('tabular-nums');
      expect(el.className).toContain('font-mono');
    });
  });
});
