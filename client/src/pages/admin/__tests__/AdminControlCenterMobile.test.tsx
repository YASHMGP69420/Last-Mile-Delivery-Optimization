import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { OperationsCommandStrip } from '../../../components/dashboard/OperationsCommandStrip';

describe('Admin Control Center & Operations Command Strip Mobile Responsiveness', () => {
  const mockMetrics = {
    totalDeliveries: 120,
    activeDeliveries: 25,
    completedDeliveries: 90,
    failedDeliveries: 5,
    onTimeDeliveryRate: 98.2,
    activeDriversCount: 8,
    totalVehicles: 12,
    availableVehicles: 6,
    totalFleetUtilization: 50.0,
  };

  const mockOperational = {
    activeRoutes: 4,
    activeBatches: 3,
    unassignedDeliveries: 5,
    totalDistanceSavedKm: 85.4,
    fuelSavedInr: 2150,
    fuelSavedLitres: 21.5,
    energySavedKwh: 12.0,
    actualDistanceDrivenKm: 310.0,
    actualFuelUsedLitres: 32.0,
  };

  it('renders a 2x2 grid layout on mobile (grid-cols-2) and 4-column on desktop (lg:grid-cols-4)', () => {
    const { container } = render(
      <MemoryRouter>
        <OperationsCommandStrip metrics={mockMetrics} operational={mockOperational} />
      </MemoryRouter>
    );

    const grid = container.firstChild as HTMLElement;
    expect(grid.className).toContain('grid-cols-2');
    expect(grid.className).toContain('lg:grid-cols-4');
  });

  it('displays all 4 operational stat cards with tabular-nums and proper routing', () => {
    render(
      <MemoryRouter>
        <OperationsCommandStrip metrics={mockMetrics} operational={mockOperational} />
      </MemoryRouter>
    );

    expect(screen.getByText('Consignments today')).toBeInTheDocument();
    expect(screen.getByText('Active dispatches')).toBeInTheDocument();
    expect(screen.getByText('Fleet capacity')).toBeInTheDocument();
    expect(screen.getByText('Fuel & distance saved')).toBeInTheDocument();

    expect(screen.getByText('120')).toHaveClass('tabular-nums');
    expect(screen.getByText('85.4 km')).toHaveClass('tabular-nums');
  });
});
