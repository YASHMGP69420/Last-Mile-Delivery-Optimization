import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CurrentStopHeroCard } from '../CurrentStopHeroCard';
import { DriverVehicleStatusCard } from '../DriverVehicleStatusCard';

describe('DriverCockpitUnslop Verification', () => {
  it('renders CurrentStopHeroCard with tactile sentence-case microcopy, tabular numbers, and touch targets', () => {
    const mockStop = {
      id: 'stop-101',
      deliveryId: 'del-101',
      orderReference: 'ORD-9876',
      recipientName: 'Smruti Rekha',
      recipientPhone: '+919876543210',
      address: { street: 'Janpath Road, Saheed Nagar', city: 'Bhubaneswar' },
      priority: 'Cold Chain',
      status: 'ARRIVED',
      sequenceOrder: 3,
      estimatedArrival: '14:30',
      weightKg: 4.5,
    };

    render(
      <CurrentStopHeroCard
        stop={mockStop}
        totalStops={12}
        currentStopIndex={3}
        onMarkArrived={vi.fn()}
        onCompleteStop={vi.fn()}
        onSkipStop={vi.fn()}
      />
    );

    // Verify tabular-nums progress indicator
    const progress = screen.getByTestId('route-progress');
    expect(progress).toHaveTextContent('3/12');
    expect(progress.className).toContain('tabular-nums');

    // Verify sentence-case micro-tags
    expect(screen.getByText('Cold chain')).toBeInTheDocument();
    expect(screen.getByText('At stop')).toBeInTheDocument();

    // Verify touch target on navigation button
    const navLink = screen.getByRole('link', { name: /start google maps navigation/i });
    expect(navLink.className).toContain('min-h-[44px]');
  });

  it('renders DriverVehicleStatusCard with quiet typography and tabular metrics', () => {
    const mockVehicle = {
      registrationNumber: 'OD-02-AX-9911',
      model: 'Tata Ace EV',
      type: 'VAN',
      fuelType: 'ELECTRIC',
      capacityKg: 1000,
      currentPayloadKg: 350,
      batteryLevelPercent: 82,
    };

    const mockShift = {
      status: 'IN_PROGRESS',
      startOdometerKm: 14200,
      startFuelOrCharge: 95,
      fuelUnit: '%',
    };

    const mockMetrics = {
      totalStops: 10,
      completedStops: 4,
      remainingStops: 6,
    };

    render(
      <DriverVehicleStatusCard
        vehicle={mockVehicle}
        shift={mockShift}
        metrics={mockMetrics}
        onEndShift={vi.fn()}
      />
    );

    // Registration and type
    expect(screen.getByText('OD-02-AX-9911')).toBeInTheDocument();
    expect(screen.getByText('VAN')).toBeInTheDocument();

    // Tabular battery & payload
    expect(screen.getByText('95%')).toBeInTheDocument();
    expect(screen.getByText('350/1000 kg')).toBeInTheDocument();

    // Sentence-case shift progress
    expect(screen.getByText('Shift progress:')).toBeInTheDocument();
    expect(screen.getByText('4 done')).toBeInTheDocument();
    expect(screen.getByText('6 left')).toBeInTheDocument();
  });
});
